import { CHAT_SYSTEM_PROMPT, chatContext, diagnosisSystemPrompt } from "./gemini-api";
import { normalizeDiagnosis, parseJsonObject } from "./meta-api";
import { assertPublicHttpsUrl } from "./safe-url";
import type { DiagnosisResult } from "./types";

// Any provider that speaks the OpenAI chat/completions format
// (OpenAI, OpenRouter, Groq, Meta Llama API, ...), used with the visitor's own key.
export type OpenAICompatibleConfig = {
  baseUrl: string;
  apiKey: string;
  model: string;
  label: string;
};

type Content =
  | string
  | Array<{ type: "text"; text: string } | { type: "image_url"; image_url: { url: string } }>;

function content(text: string, imageDataUrl?: string | null): Content {
  return imageDataUrl
    ? [
        { type: "text", text },
        { type: "image_url", image_url: { url: imageDataUrl } },
      ]
    : text;
}

async function complete(config: OpenAICompatibleConfig, system: string, user: Content) {
  const base = await assertPublicHttpsUrl(config.baseUrl);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 90_000);
  try {
    const response = await fetch(`${base}/chat/completions`, {
      method: "POST",
      redirect: "error",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: config.model,
        temperature: 0.2,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
    });
    const payload = (await response.json().catch(() => ({}))) as {
      error?: { message?: string } | string;
      choices?: Array<{ message?: { content?: string } }>;
    };
    if (!response.ok) {
      const err = typeof payload.error === "string" ? payload.error : payload.error?.message;
      throw new Error(`${config.label}: ${err ?? `HTTP ${response.status}`}`);
    }
    const text = payload.choices?.[0]?.message?.content?.trim();
    if (!text) throw new Error(`${config.label} returned an empty answer.`);
    return text;
  } finally {
    clearTimeout(timer);
  }
}

export async function requestDiagnosis(
  config: OpenAICompatibleConfig,
  options: { imageName?: string; imageDataUrl?: string | null },
): Promise<DiagnosisResult> {
  const text = await complete(
    config,
    diagnosisSystemPrompt(),
    content(`Diagnose this circuit photo (${options.imageName ?? "circuit.jpg"}).`, options.imageDataUrl),
  );
  return normalizeDiagnosis(parseJsonObject(text), config.label);
}

export async function requestChat(
  config: OpenAICompatibleConfig,
  options: { message: string; diagnosis: DiagnosisResult | null; imageDataUrl?: string | null },
): Promise<string> {
  return complete(
    config,
    CHAT_SYSTEM_PROMPT,
    content(`${chatContext(options.diagnosis)}\n\nStudent question: ${options.message}`, options.imageDataUrl),
  );
}
