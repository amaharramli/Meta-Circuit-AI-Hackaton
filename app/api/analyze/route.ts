import { NextResponse } from "next/server";
import * as gemini from "@/lib/gemini-api";
import * as meta from "@/lib/meta-api";
import { mockChatReply, mockDiagnosis } from "@/lib/mock-diagnosis";
import type { DiagnosisResult } from "@/lib/types";

export const maxDuration = 120;

type AnalyzeBody = {
  modelId?: string;
  imageName?: string;
  imageDataUrl?: string | null;
  message?: string;
  diagnosis?: DiagnosisResult | null;
};

export async function POST(request: Request) {
  let body: AnalyzeBody;
  try {
    body = (await request.json()) as AnalyzeBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  // Provider: Gemini Vision first (current choice), Meta as backup.
  // Demo mode: with no key at all, the public demo still works with a clearly labelled sample result.
  const provider = gemini.hasGeminiKey() ? gemini : meta.hasLiveApiKey() ? meta : null;
  const { requestChat, requestDiagnosis } = provider ?? meta;

  if (!provider) {
    if (body.message) {
      return NextResponse.json({ reply: mockChatReply(body.message, body.diagnosis ?? null) });
    }
    if (!body.imageDataUrl) {
      return NextResponse.json(
        { error: "Upload a circuit photo before running analysis." },
        { status: 400 },
      );
    }
    await new Promise((resolve) => setTimeout(resolve, 1400));
    return NextResponse.json({
      diagnosis: mockDiagnosis(body.modelId ?? "gemini-flash"),
      imageName: body.imageName ?? "circuit.png",
    });
  }

  try {
    if (body.message) {
      const reply = await requestChat({
        modelId: body.modelId ?? "gemini-flash",
        message: body.message,
        diagnosis: body.diagnosis ?? null,
        imageDataUrl: body.imageDataUrl,
      });
      return NextResponse.json({ reply });
    }

    if (!body.imageDataUrl) {
      return NextResponse.json(
        { error: "Upload a circuit photo before running analysis." },
        { status: 400 },
      );
    }

    const diagnosis = await requestDiagnosis({
      modelId: body.modelId ?? "gemini-flash",
      imageName: body.imageName,
      imageDataUrl: body.imageDataUrl,
    });

    return NextResponse.json({
      diagnosis,
      imageName: body.imageName ?? "circuit.png",
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "AI request failed.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
