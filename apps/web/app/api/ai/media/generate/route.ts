import { NextResponse } from "next/server";
import { AiGatewayError } from "@/lib/core";
import { getModelGateway } from "@/lib/ai";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const KINDS = new Set(["image", "video", "audio"]);

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
  }
  const kind = typeof body.kind === "string" ? body.kind : "";
  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  if (!KINDS.has(kind)) {
    return NextResponse.json({ ok: false, error: "kind must be image, video, or audio" }, { status: 400 });
  }
  if (!prompt || prompt.length > 4000) {
    return NextResponse.json({ ok: false, error: "prompt must be between 1 and 4000 characters" }, { status: 400 });
  }
  const model = typeof body.model === "string" && body.model.trim() ? body.model.trim().slice(0, 160) : undefined;
  const params =
    body.params && typeof body.params === "object" && !Array.isArray(body.params)
      ? (body.params as Record<string, unknown>)
      : undefined;
  const requestKey =
    typeof body.requestKey === "string" && body.requestKey.trim() ? body.requestKey.trim().slice(0, 120) : undefined;
  try {
    const job = await getModelGateway().generateMedia({
      kind: kind as "image" | "video" | "audio",
      prompt,
      model,
      params,
      requestKey
    });
    return NextResponse.json({
      ok: true,
      job: {
        id: job.id,
        kind: job.kind,
        model: job.model,
        taskId: job.taskId,
        state: job.state,
        resultUrls: job.resultUrls,
        costUnits: job.costUnits,
        refunded: job.refunded,
        error: job.error
      }
    });
  } catch (error) {
    const status = error instanceof AiGatewayError && error.code === "media_model_required" ? 400 : 502;
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Media generation failed" },
      { status }
    );
  }
}
