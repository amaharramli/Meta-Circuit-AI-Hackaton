// Models shown in the lab workspace. For now every check runs on Google Gemini (vision).
export const AI_MODELS = [
  {
    id: "gemini-flash",
    name: "Gemini Flash",
    tag: "Vision + Reasoning",
    description: "Reads the breadboard photo, traces the wiring and explains the faults.",
    apiModel: "gemini-3.8-flash",
  },
  {
    id: "gemini-flash-lite",
    name: "Gemini Flash-Lite",
    tag: "Fast",
    description: "Quicker, lighter check for simple circuits.",
    apiModel: "gemini-3.5-flash-lite",
  },
] as const;

export type ModelId = (typeof AI_MODELS)[number]["id"];

/** @deprecated kept for older imports */
export const META_MODELS = AI_MODELS;
/** @deprecated kept for older imports */
export type MetaModelId = ModelId;

export function getModel(id: string) {
  return AI_MODELS.find((model) => model.id === id) ?? AI_MODELS[0];
}
