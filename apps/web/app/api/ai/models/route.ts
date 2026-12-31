import { NextResponse } from "next/server";
import { getModelGateway } from "@/lib/ai";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const TYPES = new Set(["chat", "image", "video", "audio"]);

export async function GET(request: Request) {
  const url = new URL(request.url);
  const type = url.searchParams.get("type") ?? undefined;
  if (type && !TYPES.has(type)) {
    return NextResponse.json({ ok: false, error: "type must be chat, image, video, or audio" }, { status: 400 });
  }
  try {
    const models = await getModelGateway().listModels(type as "chat" | "image" | "video" | "audio" | undefined);
    return NextResponse.json({
      ok: true,
      models: models.map((model) => ({
        name: model.name,
        displayName: model.display_name,
        type: model.type,
        tags: model.tags ?? [],
        description: model.description,
        availableForThisKey: model.available_for_this_key
      }))
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Could not load OHUB models" },
      { status: 502 }
    );
  }
}
