"use client";

import { useEffect, useState } from "react";
import { DiagnosisPanel } from "@/components/DiagnosisPanel";
import { Header } from "@/components/Header";
import { UploadPanel } from "@/components/UploadPanel";
import type { MetaModelId } from "@/lib/models";
import type { ChatMessage, DiagnosisResult } from "@/lib/types";

export default function Home() {
  const [modelId, setModelId] = useState<MetaModelId>("muse-spark");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [chatting, setChatting] = useState(false);
  const [diagnosis, setDiagnosis] = useState<DiagnosisResult | null>(null);
  const [chat, setChat] = useState<ChatMessage[]>([]);

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  async function fileToDataUrl(next: File) {
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Could not read the image."));
      reader.readAsDataURL(next);
    });
  }

  async function analyze() {
    if (!file) return;
    setAnalyzing(true);
    setChat([]);
    try {
      const imageDataUrl = await fileToDataUrl(file);
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          modelId,
          imageName: file.name,
          imageDataUrl,
        }),
      });
      const data = (await response.json()) as {
        diagnosis?: DiagnosisResult;
        error?: string;
      };
      if (!response.ok || !data.diagnosis) {
        setChat([
          {
            id: crypto.randomUUID(),
            role: "assistant",
            content: data.error ?? "Analysis failed. Check META_API_KEY and try again.",
          },
        ]);
        return;
      }
      setDiagnosis(data.diagnosis);
      setChat([
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: `I reviewed ${file.name} with ${data.diagnosis.model} over the Meta Model API. Ask a follow-up about any finding.`,
        },
      ]);
    } catch (error) {
      setChat([
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content:
            error instanceof Error
              ? error.message
              : "Could not reach the analysis API.",
        },
      ]);
    } finally {
      setAnalyzing(false);
    }
  }

  async function send(message: string) {
    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: message,
    };
    setChat((current) => [...current, userMessage]);
    setChatting(true);
    try {
      const imageDataUrl = file ? await fileToDataUrl(file) : null;
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          modelId,
          message,
          diagnosis,
          imageDataUrl,
        }),
      });
      const data = (await response.json()) as { reply?: string; error?: string };
      setChat((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: data.reply ?? data.error ?? "No reply from Meta Model API.",
        },
      ]);
    } finally {
      setChatting(false);
    }
  }

  return (
    <div className="circuit-grid min-h-screen">
      <Header />
      <main className="mx-auto grid max-w-7xl items-start gap-6 px-4 py-6 sm:px-6 lg:h-[calc(100vh-73px)] lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.15fr)] lg:overflow-hidden">
        <UploadPanel
          modelId={modelId}
          onModelChange={setModelId}
          file={file}
          previewUrl={previewUrl}
          onFile={(next) => {
            setFile(next);
            setDiagnosis(null);
            setChat([]);
          }}
          analyzing={analyzing}
          onAnalyze={analyze}
        />
        <DiagnosisPanel
          diagnosis={diagnosis}
          analyzing={analyzing}
          chat={chat}
          onSend={send}
          chatting={chatting}
        />
      </main>
    </div>
  );
}
