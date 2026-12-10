"use client";

import { useState } from "react";
import { PROVIDER_PRESETS, type CustomModel } from "@/lib/custom-models";

type Props = {
  onSave: (model: CustomModel) => void;
  onCancel: () => void;
};

const field =
  "w-full rounded-lg border border-line/25 bg-ink px-3 py-2 text-sm text-line placeholder:text-line/35 outline-none focus:border-amber-400/70";

export function CustomModelForm({ onSave, onCancel }: Props) {
  const [preset, setPreset] = useState<keyof typeof PROVIDER_PRESETS>("gemini");
  const [name, setName] = useState("");
  const [model, setModel] = useState("");
  const [baseUrl, setBaseUrl] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [error, setError] = useState<string | null>(null);

  const info = PROVIDER_PRESETS[preset];
  const needsUrl = info.provider === "openai";

  function save() {
    const url = (baseUrl || info.baseUrl || "").trim();
    if (!model.trim() || !apiKey.trim()) {
      setError("Model id and API key are required.");
      return;
    }
    if (needsUrl && !/^https:\/\/[^/]+/.test(url)) {
      setError("Base URL must start with https://");
      return;
    }
    onSave({
      id: `custom:${crypto.randomUUID()}`,
      name: name.trim() || `${info.label} · ${model.trim()}`,
      provider: info.provider,
      model: model.trim(),
      baseUrl: needsUrl ? url.replace(/\/$/, "") : undefined,
      apiKey: apiKey.trim(),
    });
  }

  return (
    <div className="space-y-3 rounded-xl border border-amber-400/30 bg-ink/70 p-4">
      <p className="text-sm font-semibold text-line">Add your own model</p>

      <label className="block text-xs text-line/70">
        Provider
        <select
          value={preset}
          onChange={(event) => {
            setPreset(event.target.value as keyof typeof PROVIDER_PRESETS);
            setBaseUrl("");
            setError(null);
          }}
          className={`${field} mt-1`}
        >
          {Object.entries(PROVIDER_PRESETS).map(([key, value]) => (
            <option key={key} value={key}>
              {value.label}
            </option>
          ))}
        </select>
      </label>

      <label className="block text-xs text-line/70">
        Model id <span className="text-line/40">(must support images)</span>
        <input value={model} onChange={(e) => setModel(e.target.value)} placeholder={`e.g. ${info.modelHint}`} className={`${field} mt-1 font-mono`} />
      </label>

      {needsUrl && (
        <label className="block text-xs text-line/70">
          Base URL
          <input
            value={baseUrl || info.baseUrl || ""}
            onChange={(e) => setBaseUrl(e.target.value)}
            placeholder="https://api.example.com/v1"
            className={`${field} mt-1 font-mono`}
          />
        </label>
      )}

      <label className="block text-xs text-line/70">
        API key
        <input
          type="password"
          autoComplete="off"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder="Your key"
          className={`${field} mt-1 font-mono`}
        />
      </label>

      <label className="block text-xs text-line/70">
        Name in the list <span className="text-line/40">(optional)</span>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="My GPT vision" className={`${field} mt-1`} />
      </label>

      <p className="text-[11px] leading-relaxed text-line/50">
        Your key is saved only in this browser. It is sent with your request so
        Scheme AI can call the provider, and it is never stored on our server.
        Do not use this on a shared computer.
      </p>

      {error && <p className="text-xs text-amber-300">{error}</p>}

      <div className="flex gap-2">
        <button type="button" onClick={save} className="rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-ink hover:bg-amber-300">
          Save model
        </button>
        <button type="button" onClick={onCancel} className="rounded-lg border border-line/30 px-4 py-2 text-sm text-line/80 hover:border-line/60">
          Cancel
        </button>
      </div>
    </div>
  );
}
