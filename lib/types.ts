import type { MetaModelId } from "./models";

export type Severity = "ok" | "warn" | "error";

export type LogicStep = {
  id: string;
  title: string;
  detail: string;
  status: Severity;
};

export type Finding = {
  id: string;
  title: string;
  tip: string;
  severity: Severity;
};

export type DiagnosisResult = {
  summary: string;
  confidence: number;
  model: MetaModelId | string;
  components: string[];
  logicFlow: LogicStep[];
  findings: Finding[];
  usedLiveApi: boolean;
};

export type ChatMessage = {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
};
