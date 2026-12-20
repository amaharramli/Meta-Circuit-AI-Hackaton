import type { DiagnosisResult, Finding, LogicStep, Severity } from "./types";

// Shared helpers: turn a model's text reply into a DiagnosisResult.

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

