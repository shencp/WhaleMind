import { PageHeader } from "@/components/page-header";
import { formatShort, humanCapability, humanModel, humanRiskTolerance, humanStatus, statusTone } from "@/lib/format";
import { getDictionaryForRequest } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n/template";
import { getStore, WORKSPACE_ID } from "@/lib/workbench";

export const dynamic = "force-dynamic";

export default async function MemoryPage() {
  const { locale, t } = await getDictionaryForRequest();
  const store = getStore(locale);
  const workspace = store.getWorkspace(WORKSPACE_ID);
  const constitution = store.getConstitution(WORKSPACE_ID);
  const goals = store.listGoals(WORKSPACE_ID);
  const memories = store.listMemories(WORKSPACE_ID);
  const claims = store.listClaims(WORKSPACE_ID);
  const entities = store.listEntities(WORKSPACE_ID);
  const entityNameById = new Map(entities.map((entity) => [entity.id, entity.name]));
  const cases = store.listCases(WORKSPACE_ID);
  const runs = store.listBrainRuns(WORKSPACE_ID);

  const openClaims = claims.filter((claim) => ["unknown", "assumption"].includes(claim.status));

  return (
    <>
      <PageHeader
        kicker={t.memory.kicker}
        title={t.memory.title}
        subtitle={t.memory.subtitle}
        meta={fmt(t.memory.meta, { memories: memories.length, claims: claims.length, cases: cases.length })}
      />

      <div className="banner">{t.memory.banner}</div>

      <div className="grid-2">
        <div className="stack">
          <section className="box">
            <div className="box-head">
              <h2>{t.memory.constitutionTitle}</h2>
              <span className="meta">{constitution?.version ?? "0.1.0"}</span>
            </div>
            <div className="box-pad">
              <dl className="kv">
                <dt>{t.memory.mission}</dt>
                <dd>{constitution?.mission ?? "—"}</dd>
                <dt>{t.memory.values}</dt>
                <dd>{constitution?.values?.join(" · ") || "—"}</dd>
                <dt>{t.memory.risk}</dt>
                <dd>
                  {constitution
                    ? humanRiskTolerance(constitution.riskTolerance, locale)
                    : "—"}
                </dd>
                <dt>{t.memory.brandVoice}</dt>
                <dd>{constitution?.brandVoice ?? "—"}</dd>
                <dt>{t.memory.commitments}</dt>
                <dd>{constitution?.commitments?.join(" · ") || "—"}</dd>
                <dt>{t.memory.redLines}</dt>
                <dd>{constitution?.redLines?.join(" · ") || "—"}</dd>
                <dt>{t.memory.success}</dt>
                <dd>{constitution?.successMetrics?.join(" · ") || "—"}</dd>
              </dl>
            </div>
          </section>

          <section className="box">
            <div className="box-head">
              <h2>{t.memory.goalsTitle}</h2>
              <span className="meta">{fmt(t.memory.goalsMeta, { count: goals.length })}</span>
            </div>
            <div className="list">
              {goals.map((goal) => (
                <div key={goal.id} className="list-row">
                  <div className="row-main">
                    <strong>{goal.title}</strong>
                    <span>
                      {fmt(t.memory.goalMeta, {
                        metric: goal.metric ?? "—",
                        target: goal.target ?? "—",
                        deadline: goal.deadline ?? "—"
                      })}
                    </span>
                  </div>
                  <span className={`tag ${statusTone(goal.status)}`}>
                    {humanStatus(goal.status, locale)}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="box">
            <div className="box-head">
              <h2>{t.memory.memoriesTitle}</h2>
              <span className="meta">{fmt(t.memory.memoriesMeta, { count: memories.length })}</span>
            </div>
            {memories.length > 0 ? (
              <div className="list">
                {memories.map((memory) => (
                  <div key={memory.id} className="list-row">
                    <div className="row-main">
                      <strong>{memory.title}</strong>
                      <span>{memory.content}</span>
                      <small>
                        {fmt(t.memory.memoryMeta, {
                          type: t.labels.memoryTypes[memory.type as keyof typeof t.labels.memoryTypes] ?? memory.type,
                          confidence: t.labels.confidence[memory.confidence as keyof typeof t.labels.confidence],
                          sources: memory.sourceIds.join(", ") || "—",
                          time: formatShort(memory.createdAt, locale)
                        })}
                      </small>
                    </div>
                    <span className="tag blue">
                      {t.labels.memoryTypes[memory.type as keyof typeof t.labels.memoryTypes] ?? memory.type}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty">{t.memory.noMemories}</div>
            )}
          </section>
        </div>

        <div className="stack">
          <section className="box">
            <div className="box-head">
              <h2>{t.memory.unknownsTitle}</h2>
              <span className="meta">{fmt(t.memory.unknownsMeta, { count: openClaims.length })}</span>
            </div>
            <div className="list">
              {openClaims.map((claim) => (
                <div key={claim.id} className="list-row">
                  <div className="row-main">
                    <strong>{claim.predicate}</strong>
                    <span>{typeof claim.value === "string" && claim.value ? claim.value : t.memory.confirm}</span>
                    <small>
                      {fmt(t.memory.claimMeta, {
                          entity: entityNameById.get(claim.entityId) ?? claim.entityId,
                        confidence: t.labels.confidence[claim.confidence as keyof typeof t.labels.confidence]
                      })}
                    </small>
                  </div>
                  <span className={`tag ${claim.status === "unknown" ? "blue" : "amber"}`}>
                    {t.labels.claimStatus[claim.status as keyof typeof t.labels.claimStatus] ?? claim.status}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="box">
            <div className="box-head">
              <h2>{t.memory.casesTitle}</h2>
              <span className="meta">{fmt(t.memory.casesMeta, { count: cases.length })}</span>
            </div>
            {cases.map((caseRecord) => (
              <div key={caseRecord.id} className="box-pad" style={{ borderTop: "1px solid var(--line)" }}>
                <div className="split" style={{ marginBottom: 8 }}>
                  <strong>{caseRecord.title}</strong>
                  <span className="tag amber">{t.labels.confidence[caseRecord.confidence as keyof typeof t.labels.confidence]}</span>
                </div>
                <p className="prose" style={{ fontSize: 12 }}>
                  {caseRecord.situation}
                  {"\n\n"}{t.memory.choice}: {caseRecord.options.find((option) => option.id === caseRecord.chosenOption)?.label ?? caseRecord.chosenOption}
                  {"\n"}{t.memory.costs}: {caseRecord.costs.join("; ")}
                  {"\n"}{t.memory.outcome}: {caseRecord.outcome}
                  {"\n"}{t.memory.lesson}: {caseRecord.lesson}
                </p>
              </div>
            ))}
          </section>

          <section className="box">
            <div className="box-head">
              <h2>{t.memory.runsTitle}</h2>
              <span className="meta">{fmt(t.memory.runsMeta, { count: runs.length })}</span>
            </div>
            <div className="box-pad">
              {runs.length > 0 ? (
                <div className="mono muted">
                  {runs.slice(-3).reverse().map((run) => (
                    <div key={run.id} style={{ padding: "6px 0", borderBottom: "1px dashed var(--line)" }}>
                      {humanCapability(run.capabilityId, locale)} · {humanModel(run.model, locale)} · {t.labels.brainStates[run.state] ?? run.state} · {formatShort(run.startedAt, locale)} · {fmt(t.memory.contextId, { id: run.contextPackId.slice(0, 8) })}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty">{t.memory.noRuns}</div>
              )}
              <div className="mono muted" style={{ marginTop: 10 }}>
                {fmt(t.memory.workspaceMeta, { id: workspace?.id ?? "—" })}
              </div>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
