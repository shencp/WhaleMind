import { NextResponse } from "next/server";
import { getModelGateway } from "@/lib/ai";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const taskId = url.searchParams.get("taskId")?.trim() ?? "";
  if (!taskId) return NextResponse.json({ ok: false, error: "taskId is required" }, { status: 400 });
  try {
    const status = await getModelGateway().getMediaStatus(taskId);
    return NextResponse.json({
      ok: true,
      taskId: status.taskId,
      state: status.state,
      rawState: status.rawState,
      isFinal: status.isFinal,
      resultUrls: status.resultUrls,
      costUnits: status.costUnits,
      refunded: status.refunded,
      error: status.error
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Media status failed" },
      { status: 502 }
    );
  }
}
