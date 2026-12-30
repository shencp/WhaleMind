import { NextResponse } from "next/server";
import { runOutreachTask } from "@/lib/core";
import { getStore, WORKSPACE_ID } from "@/lib/workbench";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      workspaceId?: string;
      focusEntityIds?: unknown;
    };
    const workspaceId = body.workspaceId ?? WORKSPACE_ID;
    if (workspaceId !== WORKSPACE_ID) {
      return NextResponse.json({ ok: false, error: "Unknown workspace in Sprint 0 demo" }, { status: 404 });
    }
    const focusEntityIds = Array.isArray(body.focusEntityIds)
      ? body.focusEntityIds.filter((item): item is string => typeof item === "string")
      : undefined;
    const result = runOutreachTask(getStore(), {
      workspaceId,
      focusEntityIds: focusEntityIds && focusEntityIds.length > 0 ? focusEntityIds : undefined
    });
    return NextResponse.json({
      ok: true,
      runId: result.run.id,
      contextPackId: result.contextPackId,
      artifactId: result.artifact.id,
      approvalId: result.approval.id,
      summary: result.summary
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Brain run failed" },
      { status: 500 }
    );
  }
}
