import { NextResponse } from "next/server";
import { runOutreachTaskWithAI } from "@/lib/core";
import { getKnowledgeProvider, getModelGateway } from "@/lib/ai";
import { getStore, WORKSPACE_ID } from "@/lib/workbench";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      workspaceId?: string;
      focusEntityIds?: unknown;
      locale?: unknown;
      mode?: unknown;
    };
    const workspaceId = body.workspaceId ?? WORKSPACE_ID;
    if (workspaceId !== WORKSPACE_ID) {
      return NextResponse.json({ ok: false, error: "Workspace not found in this demo" }, { status: 404 });
    }
    const focusEntityIds = Array.isArray(body.focusEntityIds)
      ? body.focusEntityIds.filter((item): item is string => typeof item === "string")
      : undefined;
    const locale = body.locale === "en" ? "en" : "zh";
    const result = await runOutreachTaskWithAI(getStore(), {
      workspaceId,
      focusEntityIds: focusEntityIds && focusEntityIds.length > 0 ? focusEntityIds : undefined,
      locale,
      mode: body.mode === "deterministic" ? "deterministic" : body.mode === "llm" ? "llm" : "auto",
      gateway: getModelGateway(),
      knowledge: getKnowledgeProvider()
    });
    return NextResponse.json({
      ok: true,
      runId: result.run.id,
      contextPackId: result.contextPackId,
      artifactId: result.artifact.id,
      approvalId: result.approval.id,
      summary: result.summary,
      mode: result.run.mode,
      model: result.run.model,
      fallbackReason: result.fallbackReason,
      knowledgeSources: result.knowledgeSources ?? []
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Little Whale could not finish" },
      { status: 500 }
    );
  }
}
