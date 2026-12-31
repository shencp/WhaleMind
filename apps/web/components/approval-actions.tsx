"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Locale } from "@/lib/i18n/config";

type Props = {
  approvalId: string;
  locale: Locale;
  labels: {
    approve: string;
    approving: string;
    reject: string;
    rejecting: string;
    note: string;
    error: string;
  };
};

export function ApprovalActions({ approvalId, locale, labels }: Props) {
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
        body: JSON.stringify({ decision, locale, note: labels.note })
      });
      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) throw new Error(data.error ?? "Approval update failed");
      router.refresh();
    } catch {
      setError(labels.error);
    } finally {
      setPending("");
    }
  }

  return (
    <div>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button className="btn primary" type="button" disabled={Boolean(pending)} onClick={() => decide("approved")}>
          {pending === "approved" ? labels.approving : labels.approve}
        </button>
        <button className="btn" type="button" disabled={Boolean(pending)} onClick={() => decide("rejected")}>
          {pending === "rejected" ? labels.rejecting : labels.reject}
        </button>
      </div>
      {error ? <div className="form-error">{error}</div> : null}
    </div>
  );
}
