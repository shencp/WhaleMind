import { PageHeader } from "@/components/page-header";
import { formatShort, humanStatus, statusTone } from "@/lib/format";
import { getStore, WORKSPACE_ID } from "@/lib/workbench";

export const dynamic = "force-dynamic";

export default function MemoryPage() {
  const store = getStore();
  const workspace = store.getWorkspace(WORKSPACE_ID);
  const constitution = store.getConstitution(WORKSPACE_ID);
  const goals = store.listGoals(WORKSPACE_ID);
  const memories = store.listMemories(WORKSPACE_ID);
  const claims = store.listClaims(WORKSPACE_ID);
  const cases = store.listCases(WORKSPACE_ID);
  const runs = store.listBrainRuns(WORKSPACE_ID);

  return (
    <>
      <PageHeader
        kicker="MEMORY / SOUL, RELATIONSHIPS, CASES"
        title="记忆与宪法"
        subtitle="让 Brain 有连续的身份、价值、关系、承诺与经验。不是会话历史，而是一家公司的长期记忆。"
        meta={`${memories.length} memories · ${claims.length} claims · ${cases.length} cases`}
      />

      <div className="banner">
        Sprint 0 先展示“被读入上下文”的结构化记忆与案例；Sprint 4 将提供编辑、遗忘、关系图与每周复盘。
      </div>

      <div className="grid-2">
        <div className="stack">
          <section className="box">
            <div className="box-head">
              <h2>Constitution / 公司宪法</h2>
              <span className="meta">{constitution?.version ?? "0.1.0"}</span>
            </div>
            <div className="box-pad">
              <dl className="kv">
                <dt>mission</dt>
                <dd>{constitution?.mission ?? "—"}</dd>
                <dt>values</dt>
                <dd>{constitution?.values?.join(" · ") || "—"}</dd>
                <dt>risk</dt>
                <dd>{constitution?.riskTolerance ?? "—"}</dd>
                <dt>brand voice</dt>
                <dd>{constitution?.brandVoice ?? "—"}</dd>
                <dt>commitments</dt>
                <dd>{constitution?.commitments?.join(" · ") || "—"}</dd>
                <dt>red lines</dt>
                <dd>{constitution?.redLines?.join(" · ") || "—"}</dd>
                <dt>success</dt>
                <dd>{constitution?.successMetrics?.join(" · ") || "—"}</dd>
              </dl>
            </div>
          </section>

          <section className="box">
            <div className="box-head">
              <h2>当前目标</h2>
              <span className="meta">{goals.length} goals</span>
            </div>
            <div className="list">
              {goals.map((goal) => (
                <div key={goal.id} className="list-row">
                  <div className="row-main">
                    <strong>{goal.title}</strong>
                    <span>{goal.metric ?? "—"} · target {goal.target ?? "—"} · due {goal.deadline ?? "—"}</span>
                  </div>
                  <span className={`tag ${statusTone(goal.status)}`}>{humanStatus(goal.status)}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="box">
            <div className="box-head">
              <h2>可检索记忆</h2>
              <span className="meta">{memories.length} memories</span>
            </div>
            {memories.length > 0 ? (
              <div className="list">
                {memories.map((memory) => (
                  <div key={memory.id} className="list-row">
                    <div className="row-main">
                      <strong>{memory.title}</strong>
                      <span>{memory.content}</span>
                      <small>
                        {memory.type} · {memory.confidence} · sources {memory.sourceIds.join(", ") || "—"} ·
                        {" "}{formatShort(memory.createdAt)}
                      </small>
                    </div>
                    <span className="tag blue">{memory.type}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty">还没有存下的记忆。</div>
            )}
          </section>
        </div>

        <div className="stack">
          <section className="box">
            <div className="box-head">
              <h2>未知与假设账本</h2>
              <span className="meta">{claims.filter((c) => ["unknown", "assumption"].includes(c.status)).length}</span>
            </div>
            <div className="list">
              {claims
                .filter((claim) => ["unknown", "assumption"].includes(claim.status))
                .map((claim) => (
                  <div key={claim.id} className="list-row">
                    <div className="row-main">
                      <strong>{claim.predicate}</strong>
                      <span>{typeof claim.value === "string" && claim.value ? claim.value : "待确认"}</span>
                      <small>entity {claim.entityId} · confidence {claim.confidence}</small>
                    </div>
                    <span className={`tag ${claim.status === "unknown" ? "blue" : "amber"}`}>{claim.status}</span>
                  </div>
                ))}
            </div>
          </section>

          <section className="box">
            <div className="box-head">
              <h2>案例记忆</h2>
              <span className="meta">{cases.length} cases</span>
            </div>
            {cases.map((caseRecord) => (
              <div key={caseRecord.id} className="box-pad" style={{ borderTop: "1px solid var(--line)" }}>
                <div className="split" style={{ marginBottom: 8 }}>
                  <strong>{caseRecord.title}</strong>
                  <span className="tag amber">{caseRecord.confidence}</span>
                </div>
                <p className="prose" style={{ fontSize: 11.5 }}>
                  {caseRecord.situation}
                  {"\n\n"}选择：{caseRecord.chosenOption}
                  {"\n"}代价：{caseRecord.costs.join("；")}
                  {"\n"}结果：{caseRecord.outcome}
                  {"\n"}教训：{caseRecord.lesson}
                </p>
              </div>
            ))}
          </section>

          <section className="box">
            <div className="box-head">
              <h2>Brain 运行记忆</h2>
              <span className="meta">{runs.length} runs</span>
            </div>
            <div className="box-pad">
              {runs.length > 0 ? (
                <div className="mono muted">
                  {runs.slice(-3).reverse().map((run) => (
                    <div key={run.id} style={{ padding: "6px 0", borderBottom: "1px dashed var(--line)" }}>
                      {run.capabilityId} · {run.state} · {formatShort(run.startedAt)} · context {run.contextPackId.slice(0, 8)}…
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty">还没有 run。先让 Brain 生成一份草稿。</div>
              )}
              <div className="mono muted" style={{ marginTop: 10 }}>
                workspace {workspace?.id} · memory is workspace-scoped
              </div>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
