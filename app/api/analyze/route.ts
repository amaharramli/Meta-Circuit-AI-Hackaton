import { NextResponse } from "next/server";
import { requestChat, requestDiagnosis } from "@/lib/meta-api";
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

  try {
    if (body.message) {
      const reply = await requestChat({
        modelId: body.modelId ?? "muse-spark",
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
      modelId: body.modelId ?? "muse-spark",
      imageName: body.imageName,
      imageDataUrl: body.imageDataUrl,
    });

    return NextResponse.json({
      diagnosis,
      imageName: body.imageName ?? "circuit.png",
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Meta Model API request failed.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
