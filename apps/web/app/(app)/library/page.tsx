import { PageHeader } from "@/components/page-header";
import { formatShort, humanStatus, statusTone } from "@/lib/format";
import { getStore, WORKSPACE_ID } from "@/lib/workbench";

export const dynamic = "force-dynamic";

export default function LibraryPage() {
  const store = getStore();
  const artifacts = store.listArtifacts(WORKSPACE_ID).slice().reverse();
  const runs = store.listBrainRuns(WORKSPACE_ID).slice().reverse();
  const contextPacks = runs
    .map((run) => store.getContextPack(WORKSPACE_ID, run.contextPackId))
    .filter(Boolean)
    .slice(0, 3);

  return (
    <>
      <PageHeader
        kicker="LIBRARY / ARTIFACTS & TRACES"
        title="产物与案例库"
        subtitle="Brain 的每次协作都应沉淀为可复用产物：草稿、报价、研究卡、SOP、报告、案例。不是一次性聊天。"
        meta={`${artifacts.length} artifacts · ${runs.length} runs`}
      />

      <div className="banner green">
        目前产物为 Sprint 0 deterministic demo；Sprint 2 接 web_research，Sprint 4 接 quote_advisor /
        memory / case 蒸馏。
      </div>

      <div className="grid-2">
        <div className="stack">
          {artifacts.map((artifact) => (
            <section className="box" key={artifact.id}>
              <div className="box-head">
                <h2>{artifact.title}</h2>
                <span className={`tag ${statusTone(artifact.status)}`}>{humanStatus(artifact.status)}</span>
              </div>
              <div className="box-pad">
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
                  <span className="tag">{artifact.type}</span>
                  <span className="tag">v{artifact.version}</span>
                  <span className="tag">{artifact.citations.length} citations</span>
                  <span className="tag">{formatShort(artifact.createdAt)}</span>
                </div>
                <pre className="prose" style={{ fontFamily: "var(--sans)", whiteSpace: "pre-wrap" }}>
                  {artifact.content}
                </pre>
                <div className="mono muted" style={{ marginTop: 12 }}>
                  sources: {artifact.sourceIds.join(", ") || "—"}
                </div>
              </div>
            </section>
          ))}
        </div>

        <div className="stack">
          <section className="box">
            <div className="box-head">
              <h2>Context Pack 快照</h2>
              <span className="meta">{contextPacks.length} latest</span>
            </div>
            {contextPacks.length > 0 ? (
              <div className="list">
                {contextPacks.map((pack) => pack ? (
                  <div key={pack.id} className="list-row">
                    <div className="row-main">
                      <strong>{pack.goal.slice(0, 46)}{pack.goal.length > 46 ? "…" : ""}</strong>
                      <span>{pack.summary}</span>
                      <small>
                        known {pack.known.length} · unknown {pack.unknown.length} · conflicts {pack.conflicts.length} ·
                        {" "}~{pack.tokenEstimate} tokens
                      </small>
                    </div>
                    <span className="tag blue">{pack.promptVersion}</span>
                  </div>
                ) : null)}
              </div>
            ) : (
              <div className="empty">还没有 ContextPack。运行一次 Brain 后，这里会出现可追溯快照。</div>
            )}
          </section>

          <section className="box">
            <div className="box-head">
              <h2>Brain trace</h2>
              <span className="meta">{runs.length} runs</span>
            </div>
            {runs.length > 0 ? (
              <div className="box-pad">
                {runs.map((run) => (
                  <div key={run.id} style={{ paddingBottom: 14, marginBottom: 14, borderBottom: "1px solid var(--line)" }}>
                    <div className="split">
                      <strong>{run.capabilityId}</strong>
                      <span className={`tag ${run.state === "waiting_approval" ? "amber" : "green"}`}>{run.state}</span>
                    </div>
                    <div className="mono muted" style={{ margin: "6px 0 10px" }}>
                      {run.model} · cost {JSON.stringify(run.cost)} · {run.latencyMs ?? 0}ms · trace {run.trace.length}
                    </div>
                    <ol className="timeline">
                      {run.trace.map((step, index) => (
                        <li key={`${step.state}-${index}`}>
                          <time>{step.state}</time>
                          <strong>{step.note}</strong>
                        </li>
                      ))}
                    </ol>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty">还没有 Brain 运行 trace。</div>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
