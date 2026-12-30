"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  approvalId: string;
  status: string;
};

export function ApprovalActions({ approvalId, status }: Props) {
  const router = useRouter();
  const [pending, setPending] = useState<"" | "approved" | "rejected">("");
  const [error, setError] = useState("");

  async function decide(decision: "approved" | "rejected") {
    setPending(decision);
    setError("");
    try {
      const response = await fetch(`/api/approvals/${approvalId}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          decision,
          note: "Sprint 0 review from web UI; approval records only, no external send."
        })
      });
      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) throw new Error(data.error ?? "Approval update failed");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setPending("");
    }
  }

  if (status !== "pending") {
    return <span className="muted">审批已结束：{status}</span>;
  }

  return (
    <div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button className="btn primary" type="button" disabled={Boolean(pending)} onClick={() => decide("approved")}>
          {pending === "approved" ? "记录中…" : "批准（仅记录）"}
        </button>
        <button className="btn" type="button" disabled={Boolean(pending)} onClick={() => decide("rejected")}>
          {pending === "rejected" ? "记录中…" : "拒绝"}
        </button>
      </div>
      {error ? <div className="form-error">{error}</div> : null}
    </div>
  );
}
