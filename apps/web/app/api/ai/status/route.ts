import { NextResponse } from "next/server";
import { getKnowledgeProvider, getModelGateway } from "@/lib/ai";
import { getStore, WORKSPACE_ID } from "@/lib/workbench";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const gateway = getModelGateway();
  const knowledge = getKnowledgeProvider();
  const store = getStore();
  const [balanceResult, knowledgeResult] = await Promise.allSettled([
    gateway.configured ? gateway.getBalance() : Promise.reject(new Error("OHUB is not configured")),
    knowledge.getStatus()
  ]);
  const runs = store.listModelRuns(WORKSPACE_ID);
  const ledger = store.listUsageLedger(WORKSPACE_ID);
  const balance = balanceResult.status === "fulfilled" ? balanceResult.value : null;
  const knowledgeStatus =
    knowledgeResult.status === "fulfilled"
      ? knowledgeResult.value
      : { connected: false, mcpAvailable: false, openApiConfigured: false, knowledgeBases: [] };
  return NextResponse.json({
    ok: true,
    gateway: {
      configured: gateway.configured,
      balance,
      routes: gateway.routes.map((route) => ({ tier: route.tier, models: route.models })),
      mediaDefaults: {
        image: gateway.mediaModelFor("image") ?? null,
        video: gateway.mediaModelFor("video") ?? null,
        audio: gateway.mediaModelFor("audio") ?? null
      },
      usage: {
        calls: runs.length,
        successes: runs.filter((run) => run.status === "success").length,
        errors: runs.filter((run) => run.status === "error").length,
        totalTokens: runs.reduce((sum, run) => sum + run.totalTokens, 0),
        costUnits: runs.reduce((sum, run) => sum + run.costUnits, 0),
        ledgerEntries: ledger.length,
        recent: runs
          .slice()
          .reverse()
          .slice(0, 6)
          .map((run) => ({
            taskKind: run.taskKind,
            tier: run.tier,
            model: run.model,
            status: run.status,
            totalTokens: run.totalTokens,
            costUnits: run.costUnits,
            costEstimated: run.costEstimated,
            latencyMs: run.latencyMs,
            errorCode: run.errorCode,
            createdAt: run.createdAt
          }))
      }
    },
    knowledge: {
      connected: knowledgeStatus.connected,
      mcpAvailable: knowledgeStatus.mcpAvailable,
      openApiConfigured: knowledgeStatus.openApiConfigured,
      knowledgeBases: knowledgeStatus.knowledgeBases.map(({ name, recommendedQuestions }) => ({
        name,
        recommendedQuestions
      }))
    }
  });
}
