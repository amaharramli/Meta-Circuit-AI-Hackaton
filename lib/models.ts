export const META_MODELS = [
  {
    id: "muse-spark",
    name: "Muse Spark",
    tag: "Vision + Reasoning",
    description: "Fast multimodal diagnosis for breadboard photos and wiring errors.",
    apiModel: "muse-spark-1.3",
  },
  {
    id: "sam-3.1",
    name: "SAM 3.1",
    tag: "Segmentation",
    description: "Segment components, traces, and jumper paths from circuit images.",
    apiModel: "sam-3.1",
  },
  {
    id: "llama-4-maverick",
    name: "Llama 4 Maverick",
    tag: "Deep Analysis",
    description: "Step-by-step logic traces, Kirchhoff checks, and repair tips.",
    apiModel: "muse-spark-1.3",
  },
] as const;

export type MetaModelId = (typeof META_MODELS)[number]["id"];

export function getModel(id: string) {
  return META_MODELS.find((model) => model.id === id) ?? META_MODELS[0];
}
