// "Bring your own model": a visitor adds a model with their own API key.
// Saved only in their browser (localStorage). The key is sent with each
// request so our server can call the provider, and it is never stored there.

export type CustomProvider = "gemini" | "openai";

export type CustomModel = {
  id: string; // "custom:<uuid>"
  name: string; // label in the dropdown
  provider: CustomProvider;
  model: string; // provider model id, e.g. gemini-3.8-flash or gpt-4o-mini
  baseUrl?: string; // only for openai-compatible providers
  apiKey: string;
};

/** What the browser sends to /api/analyze for a custom model. */
export type CustomModelRequest = Pick<CustomModel, "name" | "provider" | "model" | "baseUrl" | "apiKey">;

export const PROVIDER_PRESETS: Record<string, { label: string; provider: CustomProvider; baseUrl?: string; modelHint: string }> = {
  gemini: { label: "Google Gemini", provider: "gemini", modelHint: "gemini-3.8-flash" },
  openai: { label: "OpenAI", provider: "openai", baseUrl: "https://api.openai.com/v1", modelHint: "gpt-4o-mini" },
  openrouter: { label: "OpenRouter", provider: "openai", baseUrl: "https://openrouter.ai/api/v1", modelHint: "vision model id from OpenRouter" },
  groq: { label: "Groq", provider: "openai", baseUrl: "https://api.groq.com/openai/v1", modelHint: "vision model id from Groq" },
  meta: { label: "Meta Llama API", provider: "openai", baseUrl: "https://api.llama.com/compat/v1", modelHint: "vision model id from Meta" },
  other: { label: "Other (OpenAI-compatible)", provider: "openai", baseUrl: "https://", modelHint: "vision model id" },
};

const STORAGE_KEY = "scheme-ai-custom-models";

export function isCustomId(id: string) {
  return id.startsWith("custom:");
}

export function loadCustomModels(): CustomModel[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as CustomModel[]) : [];
    return Array.isArray(parsed) ? parsed.filter((m) => m && typeof m.id === "string") : [];
  } catch {
    return [];
  }
}

export function saveCustomModels(models: CustomModel[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(models));
  } catch {
    /* storage blocked (private mode); the model still works until reload */
  }
}

export function toRequest(model: CustomModel): CustomModelRequest {
  return {
    name: model.name,
    provider: model.provider,
    model: model.model,
    baseUrl: model.baseUrl,
    apiKey: model.apiKey,
  };
}
