import { NextResponse } from "next/server";
import { decideApproval } from "@/lib/core";
import { getStore, WORKSPACE_ID } from "@/lib/workbench";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await request.json().catch(() => ({}))) as {
      decision?: string;
      note?: string;
    };
    if (body.decision !== "approved" && body.decision !== "rejected") {
      return NextResponse.json({ ok: false, error: "decision must be approved or rejected" }, { status: 400 });
    }
    const approval = decideApproval(
      getStore(),
      WORKSPACE_ID,
      id,
      body.decision,
      "user_demo",
      typeof body.note === "string" ? body.note : ""
    );
    return NextResponse.json({
      ok: true,
      approvalId: approval.id,
      status: approval.status,
      note: "Sprint 0 records the approval decision only; no external send/payment occurs."
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Approval failed" },
      { status: 500 }
    );
  }
}
