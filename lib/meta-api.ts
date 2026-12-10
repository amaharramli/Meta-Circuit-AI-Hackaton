import { getModel } from "./models";
import type { DiagnosisResult, Finding, LogicStep, Severity } from "./types";

const DEFAULT_BASE = "https://api.meta.ai/v1";
const VISION_MODEL = "muse-spark-1.3";

type ChatContent =
  | string
  | Array<
      | { type: "text"; text: string }
      | { type: "image_url"; image_url: { url: string } }
    >;

const diagnosisSchema = {
  name: "CircuitDiagnosis",
  schema: {
    type: "object",
    properties: {
      summary: { type: "string" },
      confidence: { type: "number" },
      components: { type: "array", items: { type: "string" } },
      logicFlow: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: { type: "string" },
            title: { type: "string" },
            detail: { type: "string" },
            status: { type: "string", enum: ["ok", "warn", "error"] },
          },
          required: ["id", "title", "detail", "status"],
        },
      },
      findings: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: { type: "string" },
            title: { type: "string" },
            tip: { type: "string" },
            severity: { type: "string", enum: ["ok", "warn", "error"] },
          },
          required: ["id", "title", "tip", "severity"],
        },
      },
    },
    required: ["summary", "confidence", "components", "logicFlow", "findings"],
  },
};

export function hasLiveApiKey() {
  const apiKey = process.env.META_API_KEY?.trim();
  return Boolean(apiKey && apiKey !== "your_meta_api_key_here");
}

function apiConfig() {
  const apiKey = process.env.META_API_KEY?.trim();
  const baseUrl = (process.env.META_API_URL ?? DEFAULT_BASE).replace(/\/$/, "");
  if (!apiKey || apiKey === "your_meta_api_key_here") {
    throw new Error("META_API_KEY is missing. Set it in .env.local.");
  }
  return { apiKey, baseUrl };
}

async function metaFetch(path: string, body: unknown) {
  const { apiKey, baseUrl } = apiConfig();
  const response = await fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const payload = (await response.json().catch(() => ({}))) as Record<
    string,
    unknown
  >;

  if (!response.ok) {
    const err = payload.error as { message?: string } | string | undefined;
    const message =
      (typeof err === "string" ? err : err?.message) ??
      (typeof payload.message === "string" ? payload.message : null) ??
      `Meta Model API returned HTTP ${response.status}`;
    throw new Error(message);
  }

  return payload;
}

function extractChatText(payload: Record<string, unknown>) {
  const choices = payload.choices as
    | Array<{ message?: { content?: string } }>
    | undefined;
  const text = choices?.[0]?.message?.content?.trim();
  if (!text) {
    throw new Error("Meta Model API returned an empty completion.");
  }
  return text;
}

function extractResponseText(payload: Record<string, unknown>) {
  if (typeof payload.output_text === "string" && payload.output_text.trim()) {
    return payload.output_text.trim();
  }
  const output = payload.output as
    | Array<{
        type?: string;
        content?: Array<{ type?: string; text?: string }>;
      }>
    | undefined;
  const parts =
    output
      ?.flatMap((item) => item.content ?? [])
      .filter((part) => part.type === "output_text" && part.text)
      .map((part) => part.text as string) ?? [];
  return parts.join("\n").trim();
}

export function parseJsonObject(text: string) {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced?.[1] ?? trimmed;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1) {
    throw new Error("Model response was not valid JSON.");
  }
  return JSON.parse(candidate.slice(start, end + 1)) as Record<string, unknown>;
}

function asSeverity(value: unknown, fallback: Severity): Severity {
  return value === "ok" || value === "warn" || value === "error"
    ? value
    : fallback;
}

export function normalizeDiagnosis(
  raw: Record<string, unknown>,
  modelId: string,
  extras: string[] = [],
): DiagnosisResult {
  const components = Array.isArray(raw.components)
    ? raw.components.filter((item): item is string => typeof item === "string")
    : [];
  const logicFlow: LogicStep[] = Array.isArray(raw.logicFlow)
    ? raw.logicFlow.map((step, index) => {
        const item = (step ?? {}) as Record<string, unknown>;
        return {
          id: String(item.id ?? `step-${index + 1}`),
          title: String(item.title ?? `Step ${index + 1}`),
          detail: String(item.detail ?? ""),
          status: asSeverity(item.status, "warn"),
        };
      })
    : [];
  const findings: Finding[] = Array.isArray(raw.findings)
    ? raw.findings.map((finding, index) => {
        const item = (finding ?? {}) as Record<string, unknown>;
        return {
          id: String(item.id ?? `finding-${index + 1}`),
          title: String(item.title ?? `Finding ${index + 1}`),
          tip: String(item.tip ?? ""),
          severity: asSeverity(item.severity, "warn"),
        };
      })
    : [];

  const merged = [...extras, ...components].filter(
    (item, index, list) => list.indexOf(item) === index,
  );

  return {
    summary: String(raw.summary ?? "No summary returned."),
    confidence: Math.max(
      0,
      Math.min(1, Number(raw.confidence ?? 0.7) || 0.7),
    ),
    model: modelId,
    components: merged,
    logicFlow,
    findings,
    usedLiveApi: true,
  };
}

function userContent(prompt: string, imageDataUrl?: string | null): ChatContent {
  if (!imageDataUrl) return prompt;
  return [
    { type: "text", text: prompt },
    { type: "image_url", image_url: { url: imageDataUrl } },
  ];
}

export async function requestDiagnosis(options: {
  modelId: string;
  imageName?: string;
  imageDataUrl?: string | null;
}): Promise<DiagnosisResult> {
  const model = getModel(options.modelId);
  const samLabels =
    (model.apiModel as string) === "sam-3.1"
      ? await segmentComponents(options.imageDataUrl)
      : [];

  const developer = `You are Scheme AI, an electronics teaching assistant.
Analyze student breadboard / circuit photos. Be concrete about wiring, polarity, series vs parallel, power rails, and likely student mistakes.
Selected UI model: ${model.name} (${model.apiModel}).
Return JSON only that matches the provided schema.`;

  const prompt = [
    `Diagnose the uploaded circuit image (${options.imageName ?? "circuit.png"}).`,
    samLabels.length
      ? `SAM 3.1 located these regions: ${samLabels.join("; ")}.`
      : "",
    "Identify visible components, walk the logic/power/signal flow, and list error-detection tips with severity ok, warn, or error.",
  ]
    .filter(Boolean)
    .join("\n");

  const payload = await metaFetch("/chat/completions", {
    model: VISION_MODEL,
    reasoning_effort: "low",
    messages: [
      { role: "developer", content: developer },
      { role: "user", content: userContent(prompt, options.imageDataUrl) },
    ],
    response_format: {
      type: "json_schema",
      json_schema: diagnosisSchema,
    },
  });

  const parsed = parseJsonObject(extractChatText(payload));
  return normalizeDiagnosis(parsed, model.id, samLabels);
}

export async function requestChat(options: {
  modelId: string;
  message: string;
  diagnosis: DiagnosisResult | null;
  imageDataUrl?: string | null;
}): Promise<string> {
  const model = getModel(options.modelId);
  const context = options.diagnosis
    ? `Prior diagnosis JSON:\n${JSON.stringify(options.diagnosis)}`
    : "No diagnosis yet. If an image is attached, inspect it; otherwise ask the student to upload a photo.";

  const payload = await metaFetch("/chat/completions", {
    model: VISION_MODEL,
    reasoning_effort: "low",
    messages: [
      {
        role: "developer",
        content:
          "You are Meta Circuit AI. Answer follow-up questions about the student's circuit. Be practical and concise. Use the selected Meta model context.",
      },
      {
        role: "user",
        content: userContent(
          `${context}\nSelected model: ${model.name}.\nStudent question: ${options.message}`,
          options.imageDataUrl,
        ),
      },
    ],
  });

  return extractChatText(payload);
}

async function segmentComponents(imageDataUrl?: string | null) {
  if (!imageDataUrl) return [];

  try {
    const payload = await metaFetch("/responses", {
      model: "sam-3.1",
      input: [
        {
          type: "message",
          role: "user",
          content: [
            { type: "input_text", text: "electronic component" },
            { type: "input_image", image_url: imageDataUrl },
          ],
        },
      ],
    });
    const text = extractResponseText(payload);
    const boxes = text.match(/<\|box;[^|]+\|>/g) ?? [];
    return boxes.map((_, index) => `SAM region ${index + 1}`);
  } catch {
    return [];
  }
}
