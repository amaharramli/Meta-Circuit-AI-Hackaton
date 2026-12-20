// Scheme AI for Anna: breadboard photo -> circuit diagnosis.
// All AI calls go through Anna's own models (anna.llm.complete), billed to the user's Anna credits.
const SDK_URL = "/static/anna-apps/_sdk/latest/index.js";

const STORAGE_KEY = "scheme-ai:last";
const MAX_SIDE = 1600; // downscale photos before sending (fewer tokens, same detail)

const DIAGNOSIS_SHAPE = `Return ONLY JSON with this shape:
{
  "summary": string,
  "confidence": number,
  "components": string[],
  "logicFlow": [{ "id": string, "title": string, "detail": string, "status": "ok"|"warn"|"error" }],
  "findings":  [{ "id": string, "title": string, "tip": string, "severity": "ok"|"warn"|"error" }]
}`;

const DIAGNOSIS_PROMPT = `You are Scheme AI, a patient electronics lab assistant for students.
Look at the breadboard / circuit photo. Be concrete about wiring, rows and rails, polarity, series vs parallel, missing resistors, floating inputs and shorts.
Walk the flow power -> input -> output -> expected code behaviour (3-5 steps).
Give 2-5 findings, most serious first, each with an exact fix in its "tip" field (never leave "tip" empty). If the photo is not a circuit, say so in the summary and return empty arrays.
${DIAGNOSIS_SHAPE}`;

const CHAT_PROMPT =
  "You are Scheme AI. Answer the student's follow-up question about their own circuit. Be practical, short (under 120 words) and use simple English. Plain text, no markdown headings or tables.";

const $ = (id) => document.getElementById(id);
const els = {
  host: $("host-status"), drop: $("drop"), file: $("file"), preview: $("preview"), dropText: $("drop-text"),
  sample: $("sample-btn"), analyze: $("analyze-btn"), clear: $("clear-btn"), status: $("status"),
  empty: $("empty"), result: $("result"), summary: $("summary"), confidence: $("confidence"), model: $("model"),
  components: $("components"), flow: $("flow"), findings: $("findings"),
  chat: $("chat"), chatForm: $("chat-form"), chatInput: $("chat-input"),
};

let anna = null;
let photo = null; // { base64, mimeType, dataUrl }
let diagnosis = null;
let visionHint = null; // model name hint for a vision-capable model
let busy = false;

function setStatus(text, isError = false) {
  els.status.textContent = text;
  els.status.classList.toggle("err", isError);
}

function refreshButtons() {
  els.analyze.disabled = !anna || !photo || busy;
  els.sample.disabled = busy;
}

// ---------- photo handling ----------

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("This file could not be opened as an image."));
    img.src = src;
  });
}

async function prepare(blob) {
  if (!/^image\/(png|jpeg|webp)$/.test(blob.type)) throw new Error("Please use a PNG, JPG or WEBP photo.");
  if (blob.size > 15 * 1024 * 1024) throw new Error("This photo is too large (max 15 MB).");
  const url = URL.createObjectURL(blob);
  try {
    const img = await loadImage(url);
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    return { dataUrl, base64: dataUrl.split(",")[1], mimeType: "image/jpeg" };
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
    setStatus(anna ? "Photo ready. Click “Analyze circuit”." : "Photo ready. Open Scheme AI inside Anna to analyze it.");
  } catch (e) {
    setStatus(e.message, true);
  }
  refreshButtons();
}

els.file.addEventListener("change", () => {
  const f = els.file.files && els.file.files[0];
  if (f) usePhoto(f);
  els.file.value = "";
});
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
els.clear.addEventListener("click", () => {
  photo = null;
  els.preview.hidden = true;
  els.preview.removeAttribute("src");
  els.dropText.hidden = false;
  els.clear.hidden = true;
  setStatus("");
  refreshButtons();
});

// ---------- AI ----------

function parseJsonObject(text) {
  const trimmed = String(text || "").trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1] : trimmed;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("The AI answer was not in the expected format. Please try again.");
  return JSON.parse(candidate.slice(start, end + 1));
}

// Models sometimes use a different key for the same text; take the first non-empty one.
function pickText(obj, keys) {
  if (!obj || typeof obj !== "object") return "";
  for (const k of keys) {
    if (typeof obj[k] === "string" && obj[k].trim()) return obj[k].trim();
  }
  return "";
}

const sev = (v, fb) => (v === "ok" || v === "warn" || v === "error" ? v : fb);

function normalize(raw, model) {
  const arr = (v) => (Array.isArray(v) ? v : []);
  return {
    summary: String(raw.summary || "No summary returned."),
    confidence: Math.max(0, Math.min(1, Number(raw.confidence) || 0.7)),
    components: arr(raw.components).filter((c) => typeof c === "string"),
    logicFlow: arr(raw.logicFlow).map((s, i) => ({
      title: String((s && s.title) || `Step ${i + 1}`),
      detail: pickText(s, ["detail", "description", "text", "explanation"]),
      status: sev(s && s.status, "warn"),
    })),
    findings: arr(raw.findings).map((f, i) => ({
      title: String((f && f.title) || `Finding ${i + 1}`),
      tip: pickText(f, ["tip", "fix", "detail", "description", "solution", "text"]),
      severity: sev(f && f.severity, "warn"),
    })),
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
  if (/VISION/i.test(code) || /VISION/i.test(msg)) return "The selected AI model cannot read images. Please choose a vision model in Anna.";
  return msg || "The AI request failed. Please try again.";
}

async function complete(req) {
  return anna.llm.complete({
    ...req,
    modelPreferences: visionHint ? { hints: [{ name: visionHint }] } : undefined,
  });
}

els.analyze.addEventListener("click", async () => {
  if (!anna || !photo || busy) return;
  busy = true;
  refreshButtons();
  setStatus("Analyzing your circuit…");
  try {
    if (!visionHint) await pickVisionModel();
    const reply = await complete({
      systemPrompt: DIAGNOSIS_PROMPT,
      temperature: 0.2,
      maxTokens: 3000,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: "Diagnose this circuit photo." },
            { type: "image", data: photo.base64, mimeType: photo.mimeType },
          ],
        },
      ],
    });
    diagnosis = normalize(parseJsonObject(reply.content && reply.content.text), reply.model);
    els.chat.textContent = "";
    render();
    setStatus("Done. Ask a follow-up question on the right.");
    try { await anna.storage.set({ key: STORAGE_KEY, value: diagnosis }); } catch { /* optional */ }
  } catch (e) {
    setStatus(friendlyError(e), true);
  } finally {
    busy = false;
    refreshButtons();
  }
});

els.chatForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const q = els.chatInput.value.trim();
  if (!q || !anna || !diagnosis || busy) return;
  els.chatInput.value = "";
  addMsg("user", q);
  busy = true;
  refreshButtons();
  const thinking = addMsg("ai", "…");
  try {
    const reply = await complete({
      systemPrompt: CHAT_PROMPT,
      maxTokens: 600,
      messages: [
        {
          role: "user",
          content: { type: "text", text: `Earlier diagnosis (JSON):\n${JSON.stringify(diagnosis)}\n\nStudent question: ${q}` },
        },
      ],
    });
    setRichText(thinking, (reply.content && reply.content.text) || "No answer.");
  } catch (err) {
    thinking.textContent = friendlyError(err);
  } finally {
    busy = false;
    refreshButtons();
  }
});

// ---------- rendering ----------

// Shows **bold** as bold and drops other markdown marks. Builds DOM nodes only (no innerHTML).
function setRichText(el, text) {
  el.textContent = "";
  const clean = String(text).replace(/^#{1,6}\s+/gm, "").replace(/^\s*[*-]\s+/gm, "• ");
  clean.split(/(\*\*[^*]+\*\*)/g).forEach((part) => {
    if (/^\*\*[^*]+\*\*$/.test(part)) {
      const b = document.createElement("strong");
      b.textContent = part.slice(2, -2);
      el.appendChild(b);
    } else if (part) {
      el.appendChild(document.createTextNode(part.replace(/\*/g, "")));
    }
  });
}

function addMsg(who, text) {
  const div = document.createElement("div");
  div.className = `msg ${who}`;
  div.textContent = text;
  els.chat.appendChild(div);
  els.chat.scrollTop = els.chat.scrollHeight;
  return div;
}

function item(title, detail, status) {
  const li = document.createElement("li");
  li.className = `s-${status}`;
  const strong = document.createElement("strong");
  strong.textContent = title;
  const tag = document.createElement("span");
  tag.className = "tag";
  tag.textContent = status === "error" ? "fault" : status === "warn" ? "check" : "ok";
  strong.appendChild(tag);
  li.append(strong);
  if (detail) {
    const span = document.createElement("span");
    span.textContent = detail;
    li.append(span);
  }
  return li;
}

function render() {
  if (!diagnosis) return;
  els.empty.hidden = true;
  els.result.hidden = false;
  els.summary.textContent = diagnosis.summary;
  els.confidence.textContent = `Confidence ${Math.round(diagnosis.confidence * 100)}%`;
  els.model.textContent = diagnosis.model ? `Model: ${diagnosis.model}` : "";
  els.components.replaceChildren(
    ...diagnosis.components.map((c) => Object.assign(document.createElement("li"), { textContent: c })),
  );
  els.flow.replaceChildren(...diagnosis.logicFlow.map((s) => item(s.title, s.detail, s.status)));
  els.findings.replaceChildren(...diagnosis.findings.map((f) => item(f.title, f.tip, f.severity)));
}

// ---------- start ----------

async function main() {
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
  try {
    const saved = await anna.storage.get({ key: STORAGE_KEY });
    const value = saved && typeof saved === "object" && "value" in saved ? saved.value : saved;
    if (value && value.summary) {
      diagnosis = value;
      render();
      setStatus("Showing your last diagnosis. Add a new photo to check another circuit.");
    }
  } catch { /* nothing saved yet */ }
  refreshButtons();
  pickVisionModel();
}

main();
