// Scheme AI for Anna: breadboard photo -> structured, photo-linked circuit diagnosis.
// All AI calls go through Anna's own models (anna.llm.complete), billed to the user's Anna credits.
const SDK_URL = "/static/anna-apps/_sdk/latest/index.js";

const STORAGE_KEY = "scheme-ai:last-v2";
const MAX_SIDE = 1600; // analysis image size
const THUMB_SIDE = 900; // saved copy + chat image

// ---------------------------------------------------------------- prompts

const DIAGNOSIS_PROMPT = `You are Scheme AI, a careful electronics lab instructor for students.
You receive ONE photo of a breadboard / hobby circuit. Inspect it like a lab TA and explain it.

Rules:
- Only report what the photo supports. If something is unclear, say so in "evidence" and use severity "warn".
- Locate things on the photo with "box": [ymin, xmin, ymax, xmax], integers 0-1000 relative to the image (0,0 = top-left). Omit "box" if you cannot locate it.
- Every issue must reference the components it involves via "componentIds" (ids from "components").
- Order issues by seriousness (things that can damage parts or stop the circuit first).
- "reasoning" must trace the circuit in 4-6 steps covering Power, Ground, Input, Processing and Output (skip a stage only if the circuit has none), each with a concrete observation.
- List every distinct component you can see (chips, LEDs, resistors, buttons, sensors, modules, power leads); do not list each jumper wire separately.
- "nextSteps" is a short, ordered checklist a student can follow; each step links to the issues it fixes. End with a test step (what the student should see when it works).
- Plain English, short sentences, no markdown.
- If the photo is not an electronic circuit, set verdict "unknown", explain in summary, and return empty arrays.

Return ONLY one JSON object with exactly this shape:
{
  "circuitType": string,                // e.g. "Arduino LED + button"
  "summary": string,                    // 1-2 sentences: what it is meant to do and its state
  "verdict": "works" | "partly" | "fails" | "unknown",
  "confidence": number,                 // 0-1
  "photoQuality": { "ok": boolean, "tip": string },
  "components": [
    { "id": "P1", "name": string, "type": string, "role": string,
      "status": "ok" | "warn" | "error", "note": string, "box": [ymin, xmin, ymax, xmax] }
  ],
  "issues": [
    { "id": "I1", "severity": "error" | "warn", "title": string,
      "evidence": string,               // what you see in the photo
      "why": string,                    // what goes wrong because of it
      "fix": string,                    // exact action, with row / pin / value when possible
      "componentIds": ["P1"], "box": [ymin, xmin, ymax, xmax] }
  ],
  "reasoning": [
    { "id": "S1", "stage": "Power" | "Input" | "Processing" | "Output" | "Ground", "title": string,
      "detail": string, "status": "ok" | "warn" | "error", "componentIds": ["P1"], "issueIds": ["I1"] }
  ],
  "nextSteps": [ { "id": "N1", "action": string, "detail": string, "issueIds": ["I1"] } ]
}`;

const CHAT_PROMPT =
  "You are Scheme AI, a friendly electronics lab instructor. The student asks about their own circuit. " +
  "Use the photo and the earlier diagnosis. Refer to issues as 'Issue 1', 'Issue 2' and parts by name. " +
  "Answer in plain English, under 140 words, no markdown headings or tables.";

// ---------------------------------------------------------------- dom

const $ = (id) => document.getElementById(id);
const els = {
  host: $("host-status"),
  drop: $("drop"), file: $("file"), cameraFile: $("camera-file"), preview: $("preview"), dropText: $("drop-text"),
  camera: $("camera-btn"), sample: $("sample-btn"), analyze: $("analyze-btn"), clear: $("clear-btn"),
  progress: $("progress"), progressText: $("progress-text"), status: $("status"),
  capture: $("capture"), results: $("results"), compactThumb: $("compact-thumb"), newPhoto: $("new-photo-btn"),
  verdict: $("verdict"), badge: $("verdict-badge"), ctype: $("circuit-type"), summary: $("summary"),
  nFaults: $("n-faults"), nChecks: $("n-checks"), nParts: $("n-parts"), nConf: $("n-conf"), quality: $("quality"),
  stageImg: $("stage-img"), markers: $("markers"),
  tIssues: $("t-issues"), tParts: $("t-parts"),
  panels: { issues: $("panel-issues"), parts: $("panel-parts"), logic: $("panel-logic"), steps: $("panel-steps") },
  suggest: $("suggest"), chat: $("chat"), chatForm: $("chat-form"), chatInput: $("chat-input"),
};

let anna = null;
let photo = null; // { base64, mimeType, dataUrl, thumbUrl, thumbBase64 }
let diag = null; // normalized diagnosis
let visionHint = null;
let busy = false;
let layer = "issues";
let selected = null; // { kind: "issue" | "part", id }
let chatHistory = [];

// ---------------------------------------------------------------- helpers

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = v;
    else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat()) if (c != null && c !== false) node.append(c);
  return node;
}

function setStatus(text, isError = false) {
  els.status.textContent = text;
  els.status.classList.toggle("err", isError);
}

function setStep(current, doneUpTo) {
  document.querySelectorAll(".stepper li").forEach((li) => {
    const n = Number(li.dataset.step);
    li.classList.toggle("done", n <= doneUpTo);
    li.classList.toggle("current", n === current);
    if (n === current) li.setAttribute("aria-current", "step");
    else li.removeAttribute("aria-current");
  });
}

function refreshButtons() {
  els.analyze.disabled = !anna || !photo || busy;
  els.sample.disabled = busy;
  els.camera.disabled = busy;
}

// ---------------------------------------------------------------- photo input

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("This file could not be opened as an image."));
    img.src = src;
  });
}

function toCanvas(src, maxSide, crop) {
  // crop = [y0, x0, y1, x1] in 0-1000 units of src, or null for the whole image
  const sw = src.naturalWidth || src.width;
  const sh = src.naturalHeight || src.height;
  const [cy0, cx0, cy1, cx1] = crop || [0, 0, 1000, 1000];
  const sx = (cx0 / 1000) * sw, sy = (cy0 / 1000) * sh;
  const w = ((cx1 - cx0) / 1000) * sw, h = ((cy1 - cy0) / 1000) * sh;
  const scale = Math.min(1, maxSide / Math.max(w, h));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w * scale));
  c.height = Math.max(1, Math.round(h * scale));
  c.getContext("2d").drawImage(src, sx, sy, w, h, 0, 0, c.width, c.height);
  return c;
}

const FULL_SIDE = 4096; // kept in memory only, used for cropping

function variants(src, crop) {
  const dataUrl = toCanvas(src, MAX_SIDE, crop).toDataURL("image/jpeg", 0.88);
  const thumbUrl = toCanvas(src, THUMB_SIDE, crop).toDataURL("image/jpeg", 0.82);
  return { dataUrl, base64: dataUrl.split(",")[1], mimeType: "image/jpeg", thumbUrl, thumbBase64: thumbUrl.split(",")[1] };
}

async function prepare(blob) {
  if (!/^image\/(png|jpeg|webp|heic|heif)$/.test(blob.type) && blob.type !== "") {
    throw new Error("Please use a PNG, JPG or WEBP photo.");
  }
  if (blob.size > 20 * 1024 * 1024) throw new Error("This photo is too large (max 20 MB).");
  const url = URL.createObjectURL(blob);
  try {
    const img = await loadImage(url);
    const full = toCanvas(img, FULL_SIDE, null);
    return { full, crop: null, ...variants(full, null) };
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function usePhoto(blob) {
  try {
    photo = await prepare(blob);
    els.preview.src = photo.dataUrl;
    els.preview.hidden = false;
    els.dropText.hidden = true;
    els.clear.hidden = false;
    setStep(2, 1);
    setStatus(anna ? "Photo ready. Tap “Analyze circuit”." : "Photo ready. Open Scheme AI inside Anna to analyze it.");
  } catch (e) {
    setStatus(e.message, true);
  }
  refreshButtons();
}

async function dataUrlToBlob(dataUrl) {
  return (await fetch(dataUrl)).blob();
}

els.drop.addEventListener("click", () => { if (!busy) els.file.click(); });
els.drop.addEventListener("keydown", (e) => {
  if ((e.key === "Enter" || e.key === " ") && !busy) { e.preventDefault(); els.file.click(); }
});
for (const input of [els.file, els.cameraFile]) {
  input.addEventListener("change", () => {
    const f = input.files && input.files[0];
    if (f) usePhoto(f);
    input.value = "";
  });
}
["dragenter", "dragover"].forEach((t) =>
  els.drop.addEventListener(t, (e) => { e.preventDefault(); els.drop.classList.add("over"); }),
);
["dragleave", "drop"].forEach((t) =>
  els.drop.addEventListener(t, (e) => { e.preventDefault(); els.drop.classList.remove("over"); }),
);
els.drop.addEventListener("drop", (e) => {
  const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
  if (f) usePhoto(f);
});

els.sample.addEventListener("click", async () => {
  try {
    const res = await fetch("./sample-breadboard.jpg");
    await usePhoto(await res.blob());
  } catch {
    setStatus("Could not load the sample photo.", true);
  }
});

// Camera: native Anna camera on phones, the system camera picker as a fallback.
const coarse = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
els.camera.hidden = !coarse;
els.camera.addEventListener("click", async () => {
  if (anna && anna.mobile && typeof anna.mobile.camera_capture === "function") {
    try {
      const shot = await anna.mobile.camera_capture({ camera: "back", quality: 0.85 });
      if (shot && shot.data_url) { await usePhoto(await dataUrlToBlob(shot.data_url)); return; }
    } catch (e) {
      const code = (e && e.code) || "";
      if (code === "cancelled") return;
      if (code === "permission_denied_by_user") { setStatus("Camera access was denied. You can choose a photo instead.", true); return; }
    }
  }
  els.cameraFile.click();
});

els.clear.addEventListener("click", resetPhoto);
els.newPhoto.addEventListener("click", () => {
  resetPhoto();
  els.capture.scrollIntoView({ behavior: "smooth", block: "start" });
});

function resetPhoto() {
  photo = null;
  // A new photo starts a new check: hide the old result so it is not mistaken for the new one.
  els.capture.classList.remove("compact");
  els.results.hidden = true;
  selected = null;
  els.preview.hidden = true;
  els.preview.removeAttribute("src");
  els.dropText.hidden = false;
  els.clear.hidden = true;
  setStatus("");
  setStep(1, 0);
  refreshButtons();
}

// ---------------------------------------------------------------- AI

function parseJsonObject(text) {
  const trimmed = String(text || "").trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1] : trimmed;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("The AI answer was not in the expected format. Please try again.");
  return JSON.parse(candidate.slice(start, end + 1));
}

function pickText(obj, keys) {
  if (!obj || typeof obj !== "object") return "";
  for (const k of keys) if (typeof obj[k] === "string" && obj[k].trim()) return obj[k].trim();
  return "";
}

const oneOf = (v, allowed, fb) => (allowed.includes(v) ? v : fb);
const arr = (v) => (Array.isArray(v) ? v : []);

function normBox(b) {
  if (b && !Array.isArray(b) && typeof b === "object") b = b.box_2d || b.box;
  if (!Array.isArray(b) || b.length !== 4) return null;
  const n = b.map(Number);
  if (n.some((x) => !Number.isFinite(x))) return null;
  // Accept 0-1 fractions as well as 0-1000.
  const k = n.every((x) => x >= 0 && x <= 1) ? 1000 : 1;
  let [y0, x0, y1, x1] = n.map((x) => Math.max(0, Math.min(1000, x * k)));
  if (y1 < y0) [y0, y1] = [y1, y0];
  if (x1 < x0) [x0, x1] = [x1, x0];
  if (y1 - y0 < 4 || x1 - x0 < 4) return null;
  return [y0, x0, y1, x1];
}

function unionBox(boxes) {
  const b = boxes.filter(Boolean);
  if (!b.length) return null;
  return [
    Math.min(...b.map((x) => x[0])), Math.min(...b.map((x) => x[1])),
    Math.max(...b.map((x) => x[2])), Math.max(...b.map((x) => x[3])),
  ];
}

function normalize(raw, model) {
  const parts = arr(raw.components).map((c, i) => ({
    id: String((c && c.id) || `P${i + 1}`),
    label: `P${i + 1}`,
    name: pickText(c, ["name", "label"]) || `Part ${i + 1}`,
    type: pickText(c, ["type", "kind"]),
    role: pickText(c, ["role", "purpose", "function"]),
    status: oneOf(c && c.status, ["ok", "warn", "error"], "ok"),
    note: pickText(c, ["note", "detail", "description"]),
    box: normBox(c && (c.box || c.box_2d)),
  }));
  const partIds = new Set(parts.map((p) => p.id));
  const linkParts = (ids) => arr(ids).map(String).filter((id) => partIds.has(id));

  const issues = arr(raw.issues || raw.findings).map((f, i) => {
    const componentIds = linkParts(f && f.componentIds);
    const own = normBox(f && (f.box || f.box_2d));
    return {
      id: String((f && f.id) || `I${i + 1}`),
      num: i + 1,
      severity: oneOf(f && f.severity, ["error", "warn"], "warn"),
      title: pickText(f, ["title", "name"]) || `Issue ${i + 1}`,
      evidence: pickText(f, ["evidence", "observation", "detail", "description"]),
      why: pickText(f, ["why", "impact", "effect"]),
      fix: pickText(f, ["fix", "tip", "solution", "action"]),
      componentIds,
      box: own || unionBox(componentIds.map((id) => parts.find((p) => p.id === id).box)),
    };
  });
  const issueIds = new Set(issues.map((x) => x.id));
  const linkIssues = (ids) => arr(ids).map(String).filter((id) => issueIds.has(id));

  const reasoning = arr(raw.reasoning || raw.logicFlow).map((s, i) => ({
    id: String((s && s.id) || `S${i + 1}`),
    stage: pickText(s, ["stage"]) || `Step ${i + 1}`,
    title: pickText(s, ["title"]) || `Step ${i + 1}`,
    detail: pickText(s, ["detail", "description", "text"]),
    status: oneOf(s && s.status, ["ok", "warn", "error"], "warn"),
    componentIds: linkParts(s && s.componentIds),
    issueIds: linkIssues(s && s.issueIds),
  }));

  const nextSteps = arr(raw.nextSteps).map((n, i) => ({
    id: String((n && n.id) || `N${i + 1}`),
    action: pickText(n, ["action", "title", "step"]) || (typeof n === "string" ? n : `Step ${i + 1}`),
    detail: pickText(n, ["detail", "why", "description"]),
    issueIds: linkIssues(n && n.issueIds),
    done: false,
  }));
  // Fallback: a checklist straight from the fixes.
  if (!nextSteps.length) {
    issues.forEach((x, i) => {
      if (x.fix) nextSteps.push({ id: `N${i + 1}`, action: x.fix, detail: "", issueIds: [x.id], done: false });
    });
  }

  const q = raw.photoQuality && typeof raw.photoQuality === "object" ? raw.photoQuality : {};
  return {
    circuitType: pickText(raw, ["circuitType", "circuit"]),
    summary: pickText(raw, ["summary"]) || "No summary returned.",
    verdict: oneOf(raw.verdict, ["works", "partly", "fails", "unknown"], issues.some((x) => x.severity === "error") ? "fails" : "partly"),
    confidence: Math.max(0, Math.min(1, Number(raw.confidence) || 0.7)),
    photoQuality: { ok: q.ok !== false, tip: pickText(q, ["tip"]) },
    components: parts, issues, reasoning, nextSteps,
    model: model || "",
  };
}

async function pickVisionModel() {
  try {
    const { models } = await anna.llm.catalog({ serviceType: "text" });
    const vision = (models || []).filter((m) => m.capabilities && m.capabilities.supportsVision);
    const choice =
      vision.find((m) => m.isUserPreferred) ||
      vision.find((m) => /gemini/i.test(m.modelName || "")) ||
      vision[0];
    visionHint = choice ? choice.modelName : "gemini";
  } catch {
    visionHint = "gemini";
  }
}

function friendlyError(e) {
  const code = (e && (e.code || (e.data && e.data.errorCode))) || "";
  const msg = (e && e.message) || "";
  if (/quota/i.test(code) || /quota/i.test(msg)) return "You have run out of Anna AI credits for now. Please top up or try later.";
  if (/VISION/i.test(code) || /VISION/i.test(msg)) return "The selected AI model cannot read images. Please choose a vision model (for example Gemini) in Anna.";
  if (e instanceof SyntaxError) return "The AI answer was cut off or malformed. Please tap Analyze again.";
  return msg || "The AI request failed. Please try again.";
}

function complete(req) {
  return anna.llm.complete({
    ...req,
    modelPreferences: visionHint ? { hints: [{ name: visionHint }] } : undefined,
  });
}

const LOCATE_PROMPT = `Find the electronic circuit in this photo: the breadboard or board together with every module, wire and part attached to it.
Return ONLY JSON: {"found": boolean, "box": [ymin, xmin, ymax, xmax]} with integers 0-1000 relative to the image (0,0 = top-left). Make the box include all wires and parts, with no extra margin.`;

// Phone photos often show a small board on a big background. Find the board first,
// then analyze a full-resolution crop of it, so small wires and pins stay readable.
async function autoCrop() {
  if (!photo || photo.crop || photo.cropChecked) return;
  photo.cropChecked = true;
  try {
    const reply = await complete({
      systemPrompt: LOCATE_PROMPT,
      temperature: 0,
      maxTokens: 300,
      messages: [{ role: "user", content: [
        { type: "text", text: "Locate the circuit." },
        { type: "image", data: photo.thumbBase64, mimeType: "image/jpeg" },
      ] }],
    });
    const r = parseJsonObject(reply.content && reply.content.text);
    const box = r && r.found !== false ? normBox(r.box) : null;
    if (!box) return;
    // Add a margin so nothing at the edge is cut.
    const padY = (box[2] - box[0]) * 0.08 + 15;
    const padX = (box[3] - box[1]) * 0.08 + 15;
    const crop = [
      Math.max(0, box[0] - padY), Math.max(0, box[1] - padX),
      Math.min(1000, box[2] + padY), Math.min(1000, box[3] + padX),
    ];
    const area = ((crop[2] - crop[0]) * (crop[3] - crop[1])) / 1e6;
    if (area > 0.7) return; // the circuit already fills the photo
    Object.assign(photo, variants(photo.full, crop), { crop });
    els.preview.src = photo.dataUrl;
  } catch {
    /* cropping is a bonus; analyze the whole photo if it fails */
  }
}

const PROGRESS = [
  [0, 8, "Finding the circuit in your photo…"],
  [3500, 30, "Finding components…"],
  [6000, 55, "Tracing the wiring…"],
  [10000, 75, "Checking for faults…"],
  [15000, 88, "Writing your fix plan…"],
];
let progressTimers = [];
function startProgress() {
  els.progress.hidden = false;
  const bar = els.progress.querySelector(".bar span");
  progressTimers = PROGRESS.map(([t, pct, text]) =>
    setTimeout(() => { bar.style.width = pct + "%"; els.progressText.textContent = text; }, t),
  );
}
function stopProgress() {
  progressTimers.forEach(clearTimeout);
  els.progress.querySelector(".bar span").style.width = "100%";
  setTimeout(() => { els.progress.hidden = true; els.progress.querySelector(".bar span").style.width = "8%"; }, 400);
}

els.analyze.addEventListener("click", async () => {
  if (!anna || !photo || busy) return;
  busy = true;
  refreshButtons();
  setStatus("");
  startProgress();
  try {
    if (!visionHint) await pickVisionModel();
    await autoCrop();
    const reply = await complete({
      systemPrompt: DIAGNOSIS_PROMPT,
      temperature: 0.2,
      maxTokens: 8000,
      thinking: { effort: "low" },
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: "Diagnose this circuit photo. Return the JSON object only." },
            { type: "image", data: photo.base64, mimeType: photo.mimeType },
          ],
        },
      ],
    });
    diag = normalize(parseJsonObject(reply.content && reply.content.text), reply.model);
    diag.photo = photo.thumbUrl;
    diag.cropped = !!photo.crop;
    chatHistory = [];
    els.chat.textContent = "";
    selected = null;
    layer = "issues";
    renderAll();
    setStep(3, 2);
    setStatus("Done — your diagnosis is below.");
    els.results.scrollIntoView({ behavior: "smooth", block: "start" });
    save();
  } catch (e) {
    setStatus(friendlyError(e), true);
  } finally {
    stopProgress();
    busy = false;
    refreshButtons();
  }
});

// ---------------------------------------------------------------- rendering

const SEV_LABEL = { error: "Fault", warn: "Check", ok: "OK" };
const VERDICT = {
  fails: ["Will not work yet", "v-fails"],
  partly: ["Works with issues", "v-partly"],
  works: ["Looks correct", "v-works"],
  unknown: ["Could not check", ""],
};

const partById = (id) => diag.components.find((p) => p.id === id);
const issueById = (id) => diag.issues.find((x) => x.id === id);

function partChip(id) {
  const p = partById(id);
  if (!p) return null;
  return el("button", {
    type: "button", class: "chip", text: `${p.label} ${p.name}`,
    onclick: (e) => { e.stopPropagation(); select("part", id, { reveal: "photo" }); },
  });
}
function issueChip(id) {
  const x = issueById(id);
  if (!x) return null;
  return el("button", {
    type: "button", class: "chip issue", text: `Issue ${x.num}`,
    onclick: (e) => { e.stopPropagation(); select("issue", id, { reveal: "card" }); },
  });
}

function renderAll() {
  if (!diag) return;
  els.results.hidden = false;
  els.capture.classList.add("compact");
  els.compactThumb.src = diag.photo || (photo && photo.dataUrl) || "";

  // verdict
  const [vText, vClass] = VERDICT[diag.verdict] || VERDICT.unknown;
  els.verdict.className = `card verdict ${vClass}`;
  els.badge.textContent = vText;
  els.ctype.textContent = diag.circuitType;
  els.summary.textContent = diag.summary;
  els.nFaults.textContent = diag.issues.filter((x) => x.severity === "error").length;
  els.nChecks.textContent = diag.issues.filter((x) => x.severity === "warn").length;
  els.nParts.textContent = diag.components.length;
  els.nConf.textContent = `${Math.round(diag.confidence * 100)}%`;
  const notes = [];
  if (diag.cropped) notes.push("Zoomed in on your circuit automatically.");
  if (!diag.photoQuality.ok && diag.photoQuality.tip) notes.push(`Photo tip: ${diag.photoQuality.tip}`);
  els.quality.hidden = !notes.length;
  els.quality.textContent = notes.join(" ");
  els.tIssues.textContent = diag.issues.length;
  els.tParts.textContent = diag.components.length;

  // photo
  els.stageImg.src = (photo && photo.dataUrl) || diag.photo || "";
  document.querySelectorAll(".seg button").forEach((b) => {
    const on = b.dataset.layer === layer;
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", String(on));
  });

  renderIssues();
  renderParts();
  renderLogic();
  renderSteps();
  renderMarkers();
  renderSuggestions();
}

function renderIssues() {
  const p = els.panels.issues;
  p.replaceChildren();
  if (!diag.issues.length) {
    p.append(el("p", { class: "empty-note", text: diag.verdict === "unknown" ? "No circuit could be checked in this photo." : "No wiring problems found. Nice work!" }));
    return;
  }
  for (const x of diag.issues) {
    const card = el("div", {
      class: `item s-${x.severity}`, role: "button", tabindex: "0", "data-kind": "issue", "data-id": x.id,
      "aria-label": `Issue ${x.num}: ${x.title}`,
      onclick: () => select("issue", x.id, { reveal: "photo" }),
      onkeydown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select("issue", x.id, { reveal: "photo" }); } },
    },
      el("div", { class: "item-head" },
        el("span", { class: "no", text: String(x.num) }),
        el("div", {},
          el("div", { class: "item-title" }, x.title, el("span", { class: "sev", text: SEV_LABEL[x.severity] })),
          x.componentIds.length ? el("div", { class: "chips" }, x.componentIds.map(partChip)) : null,
        ),
      ),
      el("dl", {},
        x.evidence ? [el("dt", { text: "What we see" }), el("dd", { text: x.evidence })] : null,
        x.why ? [el("dt", { text: "Why it matters" }), el("dd", { text: x.why })] : null,
        x.fix ? [el("dt", { text: "How to fix" }), el("dd", { class: "fix", text: x.fix })] : null,
      ),
    );
    p.append(card);
  }
}

function renderParts() {
  const p = els.panels.parts;
  p.replaceChildren();
  if (!diag.components.length) {
    p.append(el("p", { class: "empty-note", text: "No components were recognised." }));
    return;
  }
  for (const c of diag.components) {
    const related = diag.issues.filter((x) => x.componentIds.includes(c.id)).map((x) => x.id);
    const cls = c.status === "ok" ? "s-part" : `s-${c.status}`;
    p.append(el("div", {
      class: `item ${cls}`, role: "button", tabindex: "0", "data-kind": "part", "data-id": c.id,
      "aria-label": `${c.label}: ${c.name}`,
      onclick: () => select("part", c.id, { reveal: "photo" }),
      onkeydown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select("part", c.id, { reveal: "photo" }); } },
    },
      el("div", { class: "item-head" },
        el("span", { class: "no", text: c.label }),
        el("div", {},
          el("div", { class: "item-title" }, c.name, el("span", { class: "sev", text: c.status === "ok" ? "OK" : SEV_LABEL[c.status] })),
          c.role || c.type ? el("div", { class: "sub-note", text: [c.type, c.role].filter(Boolean).join(" · ") }) : null,
          c.note ? el("div", { class: "sub-note", text: c.note }) : null,
          related.length ? el("div", { class: "chips" }, related.map(issueChip)) : null,
          !c.box ? el("div", { class: "sub-note", text: "Not marked on the photo." }) : null,
        ),
      ),
    ));
  }
}

function renderLogic() {
  const p = els.panels.logic;
  p.replaceChildren();
  if (!diag.reasoning.length) {
    p.append(el("p", { class: "empty-note", text: "No reasoning steps returned." }));
    return;
  }
  p.append(el("p", { class: "empty-note", text: "How Scheme AI followed the signal through your circuit:" }));
  const ol = el("ol", { class: "timeline" });
  for (const s of diag.reasoning) {
    ol.append(el("li", { class: `s-${s.status}` },
      el("span", { class: "dot", "aria-hidden": "true" }),
      el("div", { class: "stage-lbl", text: `${s.stage} · ${SEV_LABEL[s.status]}` }),
      el("div", { class: "item-title", text: s.title }),
      s.detail ? el("div", { class: "sub-note", text: s.detail }) : null,
      s.componentIds.length || s.issueIds.length
        ? el("div", { class: "chips" }, s.componentIds.map(partChip), s.issueIds.map(issueChip))
        : null,
    ));
  }
  p.append(ol);
}

function renderSteps() {
  const p = els.panels.steps;
  p.replaceChildren();
  const total = diag.nextSteps.length;
  const done = diag.nextSteps.filter((n) => n.done).length;
  if (total) {
    const bar = el("div", { class: "steps-bar" }, el("span"));
    bar.firstChild.style.width = `${Math.round((done / total) * 100)}%`;
    p.append(el("div", { class: "steps-head" }, bar, el("span", { class: "steps-count", text: `${done}/${total} done` })));
  }
  diag.nextSteps.forEach((n, i) => {
    const cbId = `step-${i}`;
    const cb = el("input", { type: "checkbox", id: cbId });
    cb.checked = n.done;
    cb.addEventListener("change", () => {
      n.done = cb.checked;
      renderSteps();
      const all = diag.nextSteps.every((s) => s.done);
      setStep(4, all ? 4 : 3);
      save();
    });
    p.append(el("div", { class: `todo${n.done ? " done" : ""}` },
      cb,
      el("label", { for: cbId },
        el("span", { class: "act", text: `${i + 1}. ${n.action}` }),
        n.detail ? el("span", { class: "sub-note", text: n.detail }) : null,
        n.issueIds.length ? el("span", { class: "chips" }, n.issueIds.map(issueChip)) : null,
      ),
    ));
  });
  p.append(el("div", { class: "recheck" },
    el("p", { text: "Fixed something? Take a new photo of the same circuit and analyze again to confirm." }),
    el("button", {
      type: "button", class: "secondary", text: "Check again with a new photo",
      onclick: () => { resetPhoto(); els.capture.scrollIntoView({ behavior: "smooth", block: "start" }); },
    }),
  ));
}

function markerList() {
  const out = [];
  const showIssues = layer === "issues" || layer === "all";
  const showParts = layer === "parts" || layer === "all";
  for (const c of diag.components) {
    if (!c.box) continue;
    const isSel = selected && selected.kind === "part" && selected.id === c.id;
    const linkedSel = selected && selected.kind === "issue" && (issueById(selected.id) || {}).componentIds?.includes(c.id);
    if (showParts || isSel || linkedSel) out.push({ kind: "part", id: c.id, box: c.box, tag: c.label, cls: "part", name: c.name });
  }
  for (const x of diag.issues) {
    if (!x.box) continue;
    const isSel = selected && selected.kind === "issue" && selected.id === x.id;
    if (showIssues || isSel) out.push({ kind: "issue", id: x.id, box: x.box, tag: String(x.num), cls: x.severity === "warn" ? "warn" : "", name: x.title });
  }
  return out;
}

function renderMarkers() {
  els.markers.replaceChildren();
  const W = els.markers.clientWidth || 400;
  const H = els.markers.clientHeight || 300;
  const minDx = (30 / W) * 1000;
  const minDy = (30 / H) * 1000;
  const placed = [];
  const list = markerList();
  // Issues first so their numbers keep the exact corner; parts move aside.
  list.sort((a, b) => (a.kind === b.kind ? 0 : a.kind === "issue" ? -1 : 1));
  for (const m of list) {
    const [y0, x0, y1, x1] = m.box;
    const box = el("button", {
      type: "button", class: `mk ${m.cls}`, "data-kind": m.kind, "data-id": m.id, tabindex: "-1",
      "aria-hidden": "true", onclick: () => select(m.kind, m.id, { reveal: "card" }),
    });
    box.style.top = `${y0 / 10}%`;
    box.style.left = `${x0 / 10}%`;
    box.style.width = `${(x1 - x0) / 10}%`;
    box.style.height = `${(y1 - y0) / 10}%`;
    els.markers.append(box);

    // Tag at the box's top-left corner, nudged right/down until it does not cover another tag.
    let tx = x0, ty = y0, guard = 0;
    while (placed.some(([px, py]) => Math.abs(px - tx) < minDx && Math.abs(py - ty) < minDy) && guard++ < 12) {
      tx += minDx;
      if (tx > 980) { tx = x0; ty += minDy; }
    }
    placed.push([tx, ty]);
    const tag = el("button", {
      type: "button", class: `mtag ${m.cls}`, "data-kind": m.kind, "data-id": m.id, text: m.tag,
      "aria-label": `${m.kind === "issue" ? "Issue " + m.tag : m.tag}: ${m.name}`,
      onclick: () => select(m.kind, m.id, { reveal: "card" }),
    });
    tag.style.left = `${Math.min(97, Math.max(3, tx / 10))}%`;
    tag.style.top = `${Math.min(96, Math.max(4, ty / 10))}%`;
    els.markers.append(tag);
  }
  applySelection();
}

function applySelection() {
  const linkedParts = new Set();
  if (selected && selected.kind === "issue") (issueById(selected.id) || { componentIds: [] }).componentIds.forEach((id) => linkedParts.add(id));
  const isActive = (kind, id) =>
    selected && ((kind === selected.kind && id === selected.id) || (kind === "part" && linkedParts.has(id)));
  els.markers.querySelectorAll(".mk, .mtag").forEach((m) => m.classList.toggle("active", !!isActive(m.dataset.kind, m.dataset.id)));
  els.markers.classList.toggle("dim", !!selected);
  document.querySelectorAll(".item[data-kind]").forEach((c) =>
    c.classList.toggle("active", !!(selected && c.dataset.kind === selected.kind && c.dataset.id === selected.id)),
  );
}

function select(kind, id, { reveal } = {}) {
  selected = selected && selected.kind === kind && selected.id === id ? null : { kind, id };
  renderMarkers();
  if (!selected) return;
  if (reveal === "card") {
    showTab(kind === "issue" ? "issues" : "parts");
    const card = document.querySelector(`.item[data-kind="${kind}"][data-id="${CSS.escape(id)}"]`);
    if (card) card.scrollIntoView({ behavior: "smooth", block: "nearest" });
  } else if (reveal === "photo") {
    const r = els.stageImg.getBoundingClientRect();
    if (r.bottom < 0 || r.top > window.innerHeight) els.stageImg.scrollIntoView({ behavior: "smooth", block: "center" });
  }
}

const zoomBtn = $("zoom-btn");
zoomBtn.addEventListener("click", () => {
  const card = zoomBtn.closest(".photo-card");
  const big = card.classList.toggle("big");
  zoomBtn.textContent = big ? "Fit to screen" : "Enlarge";
  zoomBtn.setAttribute("aria-pressed", String(big));
  requestAnimationFrame(renderMarkers);
});

let resizeTimer = null;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => { if (diag && !els.results.hidden) renderMarkers(); }, 150);
});
els.stageImg.addEventListener("load", () => { if (diag) renderMarkers(); });

// layers
document.querySelectorAll(".seg button").forEach((b) =>
  b.addEventListener("click", () => {
    layer = b.dataset.layer;
    document.querySelectorAll(".seg button").forEach((x) => {
      x.classList.toggle("on", x === b);
      x.setAttribute("aria-pressed", String(x === b));
    });
    renderMarkers();
  }),
);

// tabs
const TABS = ["issues", "parts", "logic", "steps"];
function showTab(name) {
  for (const t of TABS) {
    const on = t === name;
    $(`tab-${t}`).setAttribute("aria-selected", String(on));
    $(`tab-${t}`).tabIndex = on ? 0 : -1;
    els.panels[t].hidden = !on;
  }
  if (name === "steps" && diag) setStep(4, diag.nextSteps.length && diag.nextSteps.every((s) => s.done) ? 4 : 3);
}
TABS.forEach((t, i) => {
  const tab = $(`tab-${t}`);
  tab.addEventListener("click", () => showTab(t));
  tab.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const next = TABS[(i + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length];
    showTab(next);
    $(`tab-${next}`).focus();
  });
});

// ---------------------------------------------------------------- chat

function setRichText(node, text) {
  node.textContent = "";
  const clean = String(text).replace(/^#{1,6}\s+/gm, "").replace(/^\s*[*-]\s+/gm, "• ");
  clean.split(/(\*\*[^*]+\*\*)/g).forEach((part) => {
    if (/^\*\*[^*]+\*\*$/.test(part)) node.append(el("strong", { text: part.slice(2, -2) }));
    else if (part) node.append(document.createTextNode(part.replace(/\*/g, "")));
  });
}

function addMsg(who, text) {
  const div = el("div", { class: `msg ${who}` });
  if (who === "ai") setRichText(div, text);
  else div.textContent = text;
  els.chat.append(div);
  els.chat.scrollTop = els.chat.scrollHeight;
  return div;
}

function renderSuggestions() {
  els.suggest.replaceChildren();
  const qs = [];
  if (diag.issues.length) {
    qs.push("Which fix should I do first, and why?");
    qs.push(`Explain issue 1 like I'm a beginner`);
  }
  qs.push("What should the circuit do once it's fixed?");
  for (const q of qs) els.suggest.append(el("button", { type: "button", text: q, onclick: () => ask(q) }));
}

function compactDiagnosis() {
  const strip = ({ box, ...rest }) => rest;
  return JSON.stringify({
    circuitType: diag.circuitType, summary: diag.summary, verdict: diag.verdict,
    components: diag.components.map(({ box, label, ...r }) => ({ ...r, label })),
    issues: diag.issues.map(strip), reasoning: diag.reasoning, nextSteps: diag.nextSteps.map(({ done, ...r }) => r),
  });
}

async function ask(q) {
  if (!q || !anna || !diag || busy) return;
  addMsg("user", q);
  busy = true;
  refreshButtons();
  const thinking = addMsg("ai", "…");
  try {
    const content = [{ type: "text", text: `Diagnosis (JSON): ${compactDiagnosis()}\n\nStudent question: ${q}` }];
    const img = photo ? photo.thumbBase64 : diag.photo ? diag.photo.split(",")[1] : null;
    if (img) content.push({ type: "image", data: img, mimeType: "image/jpeg" });
    const messages = [...chatHistory.slice(-6), { role: "user", content }];
    const reply = await complete({ systemPrompt: CHAT_PROMPT, maxTokens: 700, temperature: 0.3, messages });
    const answer = (reply.content && reply.content.text) || "No answer.";
    setRichText(thinking, answer);
    chatHistory.push({ role: "user", content: { type: "text", text: q } }, { role: "assistant", content: { type: "text", text: answer } });
  } catch (err) {
    thinking.textContent = friendlyError(err);
  } finally {
    busy = false;
    refreshButtons();
  }
}

els.chatForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const q = els.chatInput.value.trim();
  els.chatInput.value = "";
  ask(q);
});

// ---------------------------------------------------------------- storage

async function save() {
  if (!anna || !diag) return;
  try { await anna.storage.set({ key: STORAGE_KEY, value: diag }); } catch { /* optional */ }
}

async function restore() {
  try {
    const saved = await anna.storage.get({ key: STORAGE_KEY });
    const value = saved && typeof saved === "object" && "value" in saved ? saved.value : saved;
    if (value && value.summary && Array.isArray(value.issues)) {
      diag = value;
      renderAll();
      const allDone = diag.nextSteps.length && diag.nextSteps.every((s) => s.done);
      setStep(allDone ? 4 : 3, allDone ? 4 : 2);
      setStatus("Showing your last diagnosis. Add a new photo to check another circuit.");
    }
  } catch { /* nothing saved yet */ }
}

// ---------------------------------------------------------------- start

async function main() {
  setStep(1, 0);
  try {
    const { AnnaAppRuntime } = await import(SDK_URL);
    anna = await AnnaAppRuntime.connect();
  } catch {
    els.host.textContent = "Preview only";
    els.host.classList.add("err");
    setStatus("Open Scheme AI inside Anna to run the AI diagnosis.");
    refreshButtons();
    return;
  }
  els.host.textContent = "Anna AI ready";
  els.host.classList.add("ok");
  try { await anna.window.set_title({ title: "Scheme AI" }); } catch { /* optional */ }
  await restore();
  refreshButtons();
  pickVisionModel();
}

main();
