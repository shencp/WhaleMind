"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Locale } from "@/lib/i18n/config";

type Props = {
  workspaceId: string;
  focusEntityIds: string[];
  locale: Locale;
  label: string;
  runningLabel: string;
  errorLabel: string;
};

export function RunBrainButton({
  workspaceId,
  focusEntityIds,
  locale,
  label,
  runningLabel,
  errorLabel
}: Props) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function run() {
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/brain/run", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ workspaceId, focusEntityIds, locale })
      });
      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) throw new Error(data.error ?? "Brain run failed");
      router.refresh();
    } catch {
      setError(errorLabel);
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <button className="btn primary" onClick={run} disabled={pending} type="button">
        {pending ? runningLabel : label}
      </button>
      {error ? <div className="form-error">{error}</div> : null}
    </div>
  );
}
