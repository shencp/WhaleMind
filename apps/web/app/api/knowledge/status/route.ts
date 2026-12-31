import { NextResponse } from "next/server";
import { getKnowledgeProvider } from "@/lib/ai";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  try {
    const status = await getKnowledgeProvider().getStatus();
    return NextResponse.json({
      ok: true,
      connected: status.connected,
      mcpAvailable: status.mcpAvailable,
      openApiConfigured: status.openApiConfigured,
      knowledgeBases: status.knowledgeBases,
      message: status.message
    });
  } catch (error) {
    return NextResponse.json({
      ok: false,
      connected: false,
      mcpAvailable: false,
      openApiConfigured: false,
      knowledgeBases: [],
      error: error instanceof Error ? error.message : "IMA knowledge base is unavailable"
    });
  }
}
