"use client";

import { useCallback, useRef, useState } from "react";
import { AI_MODELS } from "@/lib/models";
import type { CustomModel } from "@/lib/custom-models";
import { CustomModelForm } from "./CustomModelForm";

type UploadPanelProps = {
  modelId: string;
  onModelChange: (id: string) => void;
  customModels: CustomModel[];
  onAddCustom: (model: CustomModel) => void;
  onDeleteCustom: (id: string) => void;
  file: File | null;
  previewUrl: string | null;
  onFile: (file: File | null) => void;
  analyzing: boolean;
  onAnalyze: () => void;
};

export function UploadPanel({
  modelId,
  onModelChange,
  customModels,
  onAddCustom,
  onDeleteCustom,
  file,
  previewUrl,
  onFile,
  analyzing,
  onAnalyze,
}: UploadPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [loadingSample, setLoadingSample] = useState(false);
  const [adding, setAdding] = useState(false);
  const selectedCustom = customModels.find((model) => model.id === modelId);

  async function loadSample() {
    setLoadingSample(true);
    try {
      const response = await fetch("/samples/breadboard-led.jpg");
      const blob = await response.blob();
      onFile(new File([blob], "sample-breadboard-led.jpg", { type: "image/jpeg" }));
    } finally {
      setLoadingSample(false);
    }
  }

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
    <section className="flex flex-col gap-4 rounded-2xl border border-line/20 bg-navy-2/50 p-5 shadow-[0_20px_50px_rgba(0,0,0,0.35)] lg:max-h-full lg:overflow-y-auto">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-amber-400">
          Capture
        </p>
        <h2 className="mt-1 text-lg font-semibold text-slate-50">
          Breadboard / circuit photo
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Drop a photo of your wiring. The selected AI model will inspect
          components, logic flow, and likely faults.
        </p>
      </div>

      <div>
        <label htmlFor="model-select" className="mb-2 block text-sm font-medium text-slate-300">
          AI model
        </label>
        <select
          id="model-select"
          value={modelId}
          onChange={(event) => onModelChange(event.target.value)}
          className="w-full rounded-xl border border-slate-600 bg-ink px-3 py-2.5 text-sm text-slate-100 outline-none ring-amber-400/40 transition focus:border-amber-400/60 focus:ring-2"
        >
          <optgroup label="Scheme AI">
            {AI_MODELS.map((model) => (
              <option key={model.id} value={model.id}>
                {model.name} — {model.tag}
              </option>
            ))}
          </optgroup>
          {customModels.length > 0 && (
            <optgroup label="My models">
              {customModels.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.name}
                </option>
              ))}
            </optgroup>
          )}
        </select>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <p className="text-slate-500">
            {selectedCustom
              ? `Your model · ${selectedCustom.provider === "gemini" ? "Gemini" : selectedCustom.baseUrl} · ${selectedCustom.model}`
              : AI_MODELS.find((model) => model.id === modelId)?.description}
          </p>
          <div className="flex gap-3">
            {selectedCustom && (
              <button type="button" onClick={() => onDeleteCustom(selectedCustom.id)} className="text-line/60 hover:text-amber-300">
                Remove
              </button>
            )}
            {!adding && (
              <button type="button" onClick={() => setAdding(true)} className="font-medium text-amber-400 hover:text-amber-300">
                + Add your own model
              </button>
            )}
          </div>
        </div>
        {adding && (
          <div className="mt-3">
            <CustomModelForm
              onCancel={() => setAdding(false)}
              onSave={(model) => {
                onAddCustom(model);
                setAdding(false);
              }}
            />
          </div>
        )}
      </div>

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
            ? "border-amber-400 bg-amber-400/10"
            : "border-slate-600 bg-ink/60 hover:border-amber-500/50 hover:bg-slate-900"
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
            <p className="mt-1 text-xs text-amber-300">
              Click or drop another image to replace
            </p>
          </div>
        ) : (
          <>
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-amber-400/30 bg-amber-400/10 text-amber-300">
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
        onClick={loadSample}
        disabled={loadingSample || analyzing}
        className="-mt-1 self-start text-sm text-line/70 underline decoration-amber-400/60 underline-offset-4 transition hover:text-amber-300 disabled:opacity-50"
      >
        {loadingSample ? "Loading sample…" : "No photo? Use our sample breadboard →"}
      </button>

      <button
        type="button"
        disabled={!file || analyzing}
        onClick={onAnalyze}
        className="rounded-xl bg-amber-400 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
      >
        {analyzing ? "Running diagnosis…" : "Analyze circuit"}
      </button>
    </section>
  );
}
