"use client";

import { useEffect, useState } from "react";
import type { Messages } from "@/lib/i18n/dictionaries";
import { fmt } from "@/lib/i18n/template";

type AiLabels = Messages["settings"]["ai"];
type ModelLabels = Record<string, string>;

interface AiStatus {
  ok: boolean;
  gateway: {
    configured: boolean;
    balance: { balance: number; unit: string } | null;
    routes: Array<{ tier: string; models: string[] }>;
    usage: { calls: number; costUnits: number };
  };
  knowledge: {
    connected: boolean;
    mcpAvailable: boolean;
    openApiConfigured: boolean;
    knowledgeBases: Array<{ name: string }>;
  };
}

export function AiStatusPanel({ labels, models }: { labels: AiLabels; models: ModelLabels }) {
  const [status, setStatus] = useState<AiStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/ai/status", { cache: "no-store" });
      const data = (await response.json()) as AiStatus;
      if (!response.ok || !data.ok) throw new Error("status failed");
      setStatus(data);
    } catch {
      setError(labels.error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const gateway = status?.gateway;
  const knowledge = status?.knowledge;
  const names = knowledge?.knowledgeBases.map((base) => base.name) ?? [];
  const modelName = (model: string) => models[model] ?? model;
  const cost = gateway ? gateway.usage.costUnits.toFixed(4) : "0";

  return (
    <section className="box ai-status-panel" aria-live="polite">
      <div className="box-head">
        <h2>{labels.title}</h2>
        <button className="btn ghost ai-refresh" type="button" onClick={() => void load()} disabled={loading}>
          {loading ? labels.loading : labels.refresh}
        </button>
      </div>
      <div className="box-pad">
        <p className="prose muted">{labels.subtitle}</p>
        {error ? <div className="form-error">{error}</div> : null}
        {gateway ? (
          <>
            <div className="ai-connection-row">
              <span className={`status-dot ${gateway.configured ? "is-on" : "is-off"}`} aria-hidden="true" />
              <strong>{gateway.configured ? labels.connected : labels.notConnected}</strong>
              {gateway.balance ? (
                <span className="tag blue">
                  {labels.balance}: {gateway.balance.balance} {labels.credit}
                </span>
              ) : null}
              {gateway.usage.calls > 0 ? (
                <span className="tag">
                  {fmt(labels.recentCount, { count: gateway.usage.calls })} · {fmt(labels.recentCost, { cost })}
                </span>
              ) : null}
            </div>

            <div className="ai-status-grid">
              <div>
                <h3>{labels.routesTitle}</h3>
                <ul className="ai-route-list">
                  {gateway.routes.map((route) => (
                    <li key={route.tier}>
                      <span>{labels.routes[route.tier as keyof typeof labels.routes] ?? route.tier}</span>
                      <code>{route.models.map(modelName).join(" → ")}</code>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3>{labels.knowledgeTitle}</h3>
                <p className="prose muted knowledge-model-line">
                  {knowledge?.connected
                    ? names.length > 0
                      ? fmt(labels.knowledgeConnected, { names: names.join(" · ") })
                      : labels.knowledgeTitle
                    : labels.knowledgeDisconnected}
                </p>
                {knowledge?.connected ? (
                  <p className="mono muted">
                    {knowledge.mcpAvailable ? labels.knowledgeFull : labels.knowledgeTitles}
                  </p>
                ) : null}
                <h3>{labels.recentTitle}</h3>
                <p className="prose muted">
                  {gateway.usage.calls > 0
                    ? `${fmt(labels.recentCount, { count: gateway.usage.calls })} · ${fmt(labels.recentCost, { cost })}`
                    : labels.noRuns}
                </p>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </section>
  );
}
