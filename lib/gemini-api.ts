import { getModel } from "./models";
import { normalizeDiagnosis, parseJsonObject } from "./diagnosis-parse";
import type { DiagnosisResult } from "./types";

const API_BASE = "https://generativelanguage.googleapis.com/v1beta";

export function hasGeminiKey() {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

type Part = { text: string } | { inline_data: { mime_type: string; data: string } };

function imagePart(imageDataUrl?: string | null): Part[] {
  if (!imageDataUrl) return [];
  const match = imageDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) throw new Error("The photo could not be read. Please upload a JPG or PNG.");
  return [{ inline_data: { mime_type: match[1], data: match[2] } }];
}

/** Lets a visitor's own Gemini key/model replace ours for one request. */
export type GeminiOverride = { apiKey: string; model: string; label: string };

async function generate(options: {
  modelId: string;
  system: string;
  parts: Part[];
  json?: boolean;
  override?: GeminiOverride;
}) {
  const apiKey = options.override?.apiKey ?? process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) throw new Error("GEMINI_API_KEY is missing.");

  // GEMINI_MODEL lets you swap the model on Vercel without a code change.
  const model =
    options.override?.model ?? (process.env.GEMINI_MODEL?.trim() || getModel(options.modelId).apiModel);
  if (!/^[a-zA-Z0-9._-]+$/.test(model)) throw new Error("Model name has invalid characters.");

  const response = await fetch(`${API_BASE}/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: options.system }] },
      contents: [{ role: "user", parts: options.parts }],
      generationConfig: options.json
        ? { responseMimeType: "application/json", temperature: 0.2 }
        : { temperature: 0.4 },
    }),
  });

  const payload = (await response.json().catch(() => ({}))) as {
    error?: { message?: string };
    candidates?: Array<{ content?: { parts?: Array<{ text?: string; thought?: boolean }> } }>;
  };

  if (!response.ok) {
    throw new Error(payload.error?.message ?? `Gemini returned HTTP ${response.status}`);
  }

  const text = (payload.candidates?.[0]?.content?.parts ?? [])
    .filter((part) => part.text && !part.thought)
    .map((part) => part.text)
    .join("\n")
    .trim();
  if (!text) throw new Error("Gemini returned an empty answer. Try a clearer photo.");
  return text;
}

export const DIAGNOSIS_SHAPE = `Return ONLY JSON with this shape:
{
  "summary": string,                       // 2-3 sentences, plain English
  "confidence": number,                    // 0..1
  "components": string[],                  // parts you can see
  "logicFlow": [{ "id": string, "title": string, "detail": string, "status": "ok"|"warn"|"error" }],
  "findings":  [{ "id": string, "title": string, "tip": string, "severity": "ok"|"warn"|"error" }]
}`;

export async function requestDiagnosis(options: {
  modelId: string;
  imageName?: string;
  imageDataUrl?: string | null;
  override?: GeminiOverride;
}): Promise<DiagnosisResult> {
  const system = diagnosisSystemPrompt();
  const text = await generate({
    modelId: options.modelId,
    system,
    json: true,
    override: options.override,
    parts: [
      { text: `Diagnose this circuit photo (${options.imageName ?? "circuit.jpg"}).` },
      ...imagePart(options.imageDataUrl),
    ],
  });

  return normalizeDiagnosis(
    parseJsonObject(text),
    options.override?.label ?? getModel(options.modelId).id,
  );
}

export function diagnosisSystemPrompt() {
  return `You are Scheme AI, a patient electronics lab assistant for students.
Look at the breadboard / circuit photo. Be concrete about wiring, rows and rails, polarity, series vs parallel, missing resistors, floating inputs and shorts.
Walk the flow power -> input -> output -> expected code behaviour (3-5 steps).
Give 2-5 findings, most serious first, each with an exact fix. If the photo is not a circuit, say so in the summary and return empty arrays.
${DIAGNOSIS_SHAPE}`;
}

export const CHAT_SYSTEM_PROMPT =
  "You are Scheme AI. Answer the student's follow-up question about their own circuit. Be practical, short (under 120 words) and use simple English.";

export function chatContext(diagnosis: DiagnosisResult | null) {
  return diagnosis
    ? `Earlier diagnosis (JSON):\n${JSON.stringify(diagnosis)}`
    : "No diagnosis yet. If a photo is attached, look at it; otherwise ask the student to upload one.";
}

export async function requestChat(options: {
  modelId: string;
  message: string;
  diagnosis: DiagnosisResult | null;
  imageDataUrl?: string | null;
  override?: GeminiOverride;
}): Promise<string> {
  return generate({
    modelId: options.modelId,
    system: CHAT_SYSTEM_PROMPT,
    override: options.override,
    parts: [
      { text: `${chatContext(options.diagnosis)}\n\nStudent question: ${options.message}` },
      ...imagePart(options.imageDataUrl),
    ],
  });
}
