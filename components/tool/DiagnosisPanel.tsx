"use client";

import { useEffect, useRef, useState } from "react";
import { AI_MODELS } from "@/lib/models";
import type { ChatMessage, DiagnosisResult, Severity } from "@/lib/types";

type DiagnosisPanelProps = {
  diagnosis: DiagnosisResult | null;
  analyzing: boolean;
  chat: ChatMessage[];
  onSend: (message: string) => void;
  chatting: boolean;
};

const severityStyles: Record<Severity, string> = {
  ok: "border-emerald-500/30 bg-emerald-500/10 text-emerald-200",
  warn: "border-amber-500/30 bg-amber-500/10 text-amber-200",
  error: "border-rose-500/30 bg-rose-500/10 text-rose-200",
};

function Badge({ status }: { status: Severity }) {
  const label = status === "ok" ? "OK" : status === "warn" ? "Check" : "Fault";
  return (
    <span
      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${severityStyles[status]}`}
    >
      {label}
    </span>
  );
}

export function DiagnosisPanel({
  diagnosis,
  analyzing,
  chat,
  onSend,
  chatting,
}: DiagnosisPanelProps) {
  const [draft, setDraft] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat, analyzing]);

  const modelName = diagnosis
    ? (AI_MODELS.find((item) => item.id === diagnosis.model)?.name ?? diagnosis.model)
    : null;

  return (
    <section className="flex min-h-[640px] flex-col rounded-2xl border border-line/20 bg-navy-2/50 shadow-[0_20px_50px_rgba(0,0,0,0.35)] lg:h-full lg:min-h-0">
      <div className="border-b border-slate-800 px-5 py-4">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-amber-400">
          Assistant
        </p>
        <h2 className="mt-1 text-lg font-semibold text-slate-50">
          AI Diagnosis & Chat
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Analysis results, logic flow, and error-detection tips land here.
        </p>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
        {analyzing && (
          <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-sm text-amber-100">
            Scanning traces, component footprints, and likely open circuits…
          </div>
        )}

        {!diagnosis && !analyzing && (
          <div className="flex h-full min-h-72 flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-ink/50 px-6 text-center">
            <p className="text-sm font-medium text-slate-300">
              Waiting for a circuit photo
            </p>
            <p className="mt-2 max-w-sm text-xs text-slate-500">
              After analysis you will see detected parts, a logic walkthrough,
              and repair tips you can chat about.
            </p>
          </div>
        )}

        {diagnosis && (
          <>
            <div className="rounded-xl border border-slate-700 bg-ink/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-slate-100">
                  {modelName} diagnosis
                </p>
                <p className="font-mono text-xs text-amber-300">
                  Confidence {Math.round(diagnosis.confidence * 100)}%
                </p>
              </div>
              {!diagnosis.usedLiveApi && (
                <p className="mt-2 rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 py-2 text-xs text-amber-100">
                  Demo mode: this is a sample diagnosis that shows how Scheme AI
                  reports faults. Live analysis of your own photo is coming back
                  online soon.
                </p>
              )}
              <p className="mt-2 text-sm leading-6 text-slate-300">
                {diagnosis.summary}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {diagnosis.components.map((component) => (
                  <span
                    key={component}
                    className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono text-[11px] text-slate-300"
                  >
                    {component}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-sm font-semibold text-slate-200">
                Logic flow
              </h3>
              <ol className="space-y-2">
                {diagnosis.logicFlow.map((step, index) => (
                  <li
                    key={step.id}
                    className="rounded-xl border border-slate-700 bg-ink/60 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-slate-100">
                        <span className="mr-2 font-mono text-amber-400">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        {step.title}
                      </p>
                      <Badge status={step.status} />
                    </div>
                    <p className="mt-1 text-xs leading-5 text-slate-400">
                      {step.detail}
                    </p>
                  </li>
                ))}
              </ol>
            </div>

            <div>
              <h3 className="mb-2 text-sm font-semibold text-slate-200">
                Error detection tips
              </h3>
              <ul className="space-y-2">
                {diagnosis.findings.map((finding) => (
                  <li
                    key={finding.id}
                    className={`rounded-xl border p-3 ${severityStyles[finding.severity]}`}
                  >
                    <p className="text-sm font-semibold">{finding.title}</p>
                    <p className="mt-1 text-xs leading-5 opacity-90">
                      {finding.tip}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}

        {chat.length > 0 && (
          <div className="space-y-2 border-t border-slate-800 pt-4">
            <h3 className="text-sm font-semibold text-slate-200">Chat</h3>
            {chat.map((message) => (
              <div
                key={message.id}
                className={`max-w-[90%] rounded-2xl px-3 py-2 text-sm leading-6 ${
                  message.role === "user"
                    ? "ml-auto bg-amber-400 text-slate-950"
                    : "bg-slate-800 text-slate-200"
                }`}
              >
                {message.content}
              </div>
            ))}
            {chatting && (
              <div className="w-fit rounded-2xl bg-slate-800 px-3 py-2 text-xs text-slate-400">
                Thinking…
              </div>
            )}
            <div ref={endRef} />
          </div>
        )}
      </div>

      <form
        className="border-t border-slate-800 p-4"
        onSubmit={(event) => {
          event.preventDefault();
          const value = draft.trim();
          if (!value) return;
          onSend(value);
          setDraft("");
        }}
      >
        <div className="flex gap-2">
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Ask why the LED is dark, how to wire the switch…"
            className="flex-1 rounded-xl border border-slate-600 bg-ink px-3 py-2.5 text-sm text-slate-100 outline-none ring-amber-400/40 placeholder:text-slate-500 focus:border-amber-400/60 focus:ring-2"
          />
          <button
            type="submit"
            disabled={!draft.trim() || chatting}
            className="rounded-xl bg-slate-100 px-4 text-sm font-semibold text-slate-950 hover:bg-white disabled:bg-slate-700 disabled:text-slate-400"
          >
            Send
          </button>
        </div>
      </form>
    </section>
  );
}
