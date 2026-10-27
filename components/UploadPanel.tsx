"use client";

import { useCallback, useRef, useState } from "react";
import { META_MODELS, type MetaModelId } from "@/lib/models";

type UploadPanelProps = {
  modelId: MetaModelId;
  onModelChange: (id: MetaModelId) => void;
  file: File | null;
  previewUrl: string | null;
  onFile: (file: File | null) => void;
  analyzing: boolean;
  onAnalyze: () => void;
};

export function UploadPanel({
  modelId,
  onModelChange,
  file,
  previewUrl,
  onFile,
  analyzing,
  onAnalyze,
}: UploadPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const takeFile = useCallback(
    (next: File | null) => {
      if (!next) {
        onFile(null);
        return;
      }
      if (!next.type.startsWith("image/")) {
        return;
      }
      onFile(next);
    },
    [onFile],
  );

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-slate-700/80 bg-slate-900/70 p-5 shadow-[0_0_0_1px_rgba(15,23,42,0.6),0_20px_50px_rgba(0,0,0,0.35)] lg:max-h-full lg:overflow-y-auto">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cyan-400">
          Capture
        </p>
        <h2 className="mt-1 text-lg font-semibold text-slate-50">
          Breadboard / circuit photo
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Drop a photo of your wiring. The selected Meta model will inspect
          components, logic flow, and likely faults.
        </p>
      </div>

      <label className="block">
        <span className="mb-2 block text-sm font-medium text-slate-300">
          Meta model
        </span>
        <select
          value={modelId}
          onChange={(event) => onModelChange(event.target.value as MetaModelId)}
          className="w-full rounded-xl border border-slate-600 bg-slate-950 px-3 py-2.5 text-sm text-slate-100 outline-none ring-cyan-400/40 transition focus:border-cyan-400/60 focus:ring-2"
        >
          {META_MODELS.map((model) => (
            <option key={model.id} value={model.id}>
              {model.name} — {model.tag}
            </option>
          ))}
        </select>
        <p className="mt-2 text-xs text-slate-500">
          {META_MODELS.find((model) => model.id === modelId)?.description}
        </p>
      </label>

      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragOver(false);
          takeFile(event.dataTransfer.files[0] ?? null);
        }}
        onClick={() => inputRef.current?.click()}
        className={`flex min-h-64 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-6 text-center transition ${
          dragOver
            ? "border-cyan-400 bg-cyan-400/10"
            : "border-slate-600 bg-slate-950/60 hover:border-cyan-500/50 hover:bg-slate-900"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(event) => takeFile(event.target.files?.[0] ?? null)}
        />
        {previewUrl ? (
          <div className="w-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt="Uploaded circuit"
              className="mx-auto max-h-56 rounded-xl border border-slate-700 object-contain"
            />
            <p className="mt-3 truncate font-mono text-xs text-slate-400">
              {file?.name}
            </p>
            <p className="mt-1 text-xs text-cyan-300">
              Click or drop another image to replace
            </p>
          </div>
        ) : (
          <>
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-cyan-400/30 bg-cyan-400/10 text-cyan-300">
              <svg
                viewBox="0 0 24 24"
                className="h-6 w-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path d="M12 16V4M12 4l-4 4M12 4l4 4" />
                <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
              </svg>
            </div>
            <p className="text-sm font-medium text-slate-200">
              Drag and drop a circuit photo
            </p>
            <p className="mt-1 text-xs text-slate-500">
              PNG, JPG, or WEBP · student breadboard shots work best
            </p>
          </>
        )}
      </div>

      <button
        type="button"
        disabled={!file || analyzing}
        onClick={onAnalyze}
        className="rounded-xl bg-cyan-400 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
      >
        {analyzing ? "Running Meta diagnosis…" : "Analyze circuit"}
      </button>
    </section>
  );
}
