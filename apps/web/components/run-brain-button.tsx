"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  workspaceId: string;
  focusEntityIds: string[];
  label?: string;
};

export function RunBrainButton({ workspaceId, focusEntityIds, label = "让 Brain 生成开发信草稿" }: Props) {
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
        body: JSON.stringify({ workspaceId, focusEntityIds })
      });
      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) throw new Error(data.error ?? "Brain run failed");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <button className="btn primary" onClick={run} disabled={pending} type="button">
        {pending ? "Brain 正在工作…" : label}
      </button>
      {error ? <div className="form-error">{error}</div> : null}
    </div>
  );
}
