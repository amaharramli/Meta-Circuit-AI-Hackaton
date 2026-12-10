import { NextResponse } from "next/server";
import * as gemini from "@/lib/gemini-api";
import * as meta from "@/lib/meta-api";
import * as openaiCompat from "@/lib/openai-compatible";
import type { CustomModelRequest } from "@/lib/custom-models";
import { mockChatReply, mockDiagnosis } from "@/lib/mock-diagnosis";
import type { DiagnosisResult } from "@/lib/types";

export const maxDuration = 120;

type AnalyzeBody = {
  modelId?: string;
  imageName?: string;
  imageDataUrl?: string | null;
  message?: string;
  diagnosis?: DiagnosisResult | null;
  custom?: CustomModelRequest | null;
};

function clean(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

/** Runs a request on the visitor's own model. Their key is used once and never stored or logged. */
async function runCustom(body: AnalyzeBody) {
  const custom = body.custom!;
  const apiKey = clean(custom.apiKey, 400);
  const model = clean(custom.model, 200);
  const label = clean(custom.name, 60) || model;
  if (!apiKey || !model) throw new Error("Your custom model needs a model name and an API key.");

  if (custom.provider === "gemini") {
    const override = { apiKey, model, label };
    if (body.message) {
      return { reply: await gemini.requestChat({ modelId: "gemini-flash", message: body.message, diagnosis: body.diagnosis ?? null, imageDataUrl: body.imageDataUrl, override }) };
    }
    return { diagnosis: await gemini.requestDiagnosis({ modelId: "gemini-flash", imageName: body.imageName, imageDataUrl: body.imageDataUrl, override }) };
  }

  if (custom.provider === "openai") {
    const config = { apiKey, model, label, baseUrl: clean(custom.baseUrl, 300) };
    if (body.message) {
      return { reply: await openaiCompat.requestChat(config, { message: body.message, diagnosis: body.diagnosis ?? null, imageDataUrl: body.imageDataUrl }) };
    }
    return { diagnosis: await openaiCompat.requestDiagnosis(config, { imageName: body.imageName, imageDataUrl: body.imageDataUrl }) };
  }

  throw new Error("Unknown provider.");
}

export async function POST(request: Request) {
  let body: AnalyzeBody;
  try {
    body = (await request.json()) as AnalyzeBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (body.custom) {
    if (!body.message && !body.imageDataUrl) {
      return NextResponse.json({ error: "Upload a circuit photo before running analysis." }, { status: 400 });
    }
    try {
      const result = await runCustom(body);
      return NextResponse.json({ ...result, imageName: body.imageName ?? "circuit.png" });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Your model request failed.";
      return NextResponse.json({ error: message.slice(0, 300) }, { status: 502 });
    }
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
