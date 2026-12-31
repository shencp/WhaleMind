import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { RunBrainButton } from "@/components/run-brain-button";
import {
  formatShort,
  humanArtifactType,
  humanCapability,
  humanEntityType,
  humanModel,
  humanRelationType,
  humanStatus,
  statusTone
} from "@/lib/format";
import { getDictionaryForRequest } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n/template";
import type { Locale } from "@/lib/i18n/config";
import { DEMO_FOCUS_IDS, getStore, WORKSPACE_ID } from "@/lib/workbench";

export const dynamic = "force-dynamic";

function display(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (Array.isArray(value)) return value.map(display).join(" · ");
  if (typeof value === "object") return JSON.stringify(value, null, 2);
  return String(value);
}

function claimTone(status: string) {
  if (status === "fact") return "green";
  if (status === "assumption") return "amber";
  if (status === "unknown") return "blue";
  if (status === "disputed") return "red";
  return "";
}

export default async function CanvasDetailPage({
  params
}: {
  params: Promise<{ type: string; id: string }>;
}) {
  const { id } = await params;
  const { locale, t } = await getDictionaryForRequest();
  const store = getStore(locale);
  const entity = store.getEntity(WORKSPACE_ID, id);
  if (!entity) notFound();

  const entities = store.listEntities(WORKSPACE_ID);
  const entityById = new Map(entities.map((item) => [item.id, item]));
  const claims = store.listClaims(WORKSPACE_ID).filter((claim) => claim.entityId === entity.id);
  const allRelations = store.listRelations(WORKSPACE_ID);
  const relations = allRelations.filter((relation) => relation.fromId === entity.id || relation.toId === entity.id);
  const relatedIds = new Set<string>([entity.id, ...relations.flatMap((r) => [r.fromId, r.toId])]);
  const evidence = store
    .listEvidence(WORKSPACE_ID)
    .filter((item) => entity.evidenceIds.includes(item.id) || claims.some((claim) => claim.evidenceIds.includes(item.id)));
  const artifacts = store.listArtifacts(WORKSPACE_ID).filter((item) => item.parentObjectId === entity.id);
  const events = store
    .listEvents(WORKSPACE_ID)
    .filter((event) => event.objectIds.some((objectId) => relatedIds.has(objectId) || objectId === id))
    .reverse();
  const runs = store.listBrainRuns(WORKSPACE_ID).slice().reverse().slice(0, 4);
  const approvals = store.listApprovals(WORKSPACE_ID).filter((item) => item.status === "pending");
  const focusIds = Array.from(new Set([entity.id, ...DEMO_FOCUS_IDS]));
  const confidence = t.labels.confidence[entity.confidence as keyof typeof t.labels.confidence];
  const attributeLabels = t.labels.attributeKeys as Record<string, string | undefined>;

  return (
    <>
      <PageHeader
        kicker={fmt(t.canvas.detail.kicker, { type: humanEntityType(entity.type, locale).toUpperCase() })}
        title={entity.name}
        subtitle={entity.summary}
        meta={fmt(t.canvas.detail.meta, { id: entity.id, confidence, version: entity.version })}
      />

      <div className="canvas-toolbar">
        <Link href="/canvas" className="btn">{t.canvas.detail.back}</Link>
        <span className={`tag ${statusTone(entity.status)}`}>{humanStatus(entity.status, locale)}</span>
        <span className="tag blue">{humanEntityType(entity.type, locale)}</span>
        <span className="tag">{fmt(t.canvas.detail.evidenceMeta, { count: evidence.length })}</span>
        {entity.type === "contact" ? (
          <RunBrainButton
            workspaceId={WORKSPACE_ID}
            focusEntityIds={focusIds}
            locale={locale}
            label={t.today.runBrain}
            runningLabel={t.actions.runBrain.running}
            errorLabel={t.actions.runBrain.error}
          />
        ) : null}
        {approvals.length > 0 ? (
          <Link href="/inbox" className="btn">
            {fmt(t.canvas.detail.pendingApprovals, { count: approvals.length })}
          </Link>
        ) : null}
      </div>

      <div className="detail-grid">
        <div className="stack">
          <section className="box">
            <div className="box-head">
              <h2>{t.canvas.detail.factsTitle}</h2>
              <span className="meta">{t.canvas.detail.factsMeta}</span>
            </div>
            <div className="box-pad">
              <dl className="kv">
                {Object.entries(entity.attributes).map(([key, value]) => (
                  <div key={key} style={{ display: "contents" }}>
                    <dt>{attributeLabels[key] ?? key}</dt>
                    <dd>{display(value)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>

          <section className="box">
            <div className="box-head">
              <h2>{t.canvas.detail.relationsTitle}</h2>
              <span className="meta">{fmt(t.canvas.detail.relationsMeta, { count: relations.length })}</span>
            </div>
            {relations.length > 0 ? (
              <div className="list">
                {relations.map((relation) => {
                  const otherId = relation.fromId === entity.id ? relation.toId : relation.fromId;
                  const other = entityById.get(otherId);
                  return (
                    <div key={relation.id} className="list-row">
                      <div className="row-main">
                        <strong>{humanRelationType(relation.type, locale)}</strong>
                        <span>
                          {relation.fromId === entity.id ? t.canvas.detail.currentTo : t.canvas.detail.currentFrom}
                          {other ? (
                            <Link href={`/canvas/${other.type}/${other.id}`} className="inline-link">
                              {other.name}
                            </Link>
                          ) : (
                            otherId
                          )}
                        </span>
                        <small>
                          {relation.label ? `${relation.label} · ` : ""}
                          {fmt(t.canvas.detail.relationEvidence, {
                            ids: relation.evidenceIds.join(", ") || t.labels.none
                          })}
                        </small>
                      </div>
                      <span className="tag">
                        {t.labels.confidence[relation.confidence as keyof typeof t.labels.confidence]}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="empty">{t.canvas.detail.noRelations}</div>
            )}
          </section>

          <section className="box">
            <div className="box-head">
              <h2>{t.canvas.detail.claimsTitle}</h2>
              <span className="meta">{fmt(t.canvas.detail.claimsMeta, { count: claims.length })}</span>
            </div>
            {claims.length > 0 ? (
              <div className="list">
                {claims.map((claim) => (
                  <div key={claim.id} className="list-row">
                    <div className="row-main">
                      <strong>{claim.predicate}</strong>
                      <span>{display(claim.value) || t.canvas.detail.confirm}</span>
                      <small>
                        {fmt(t.memory.claimMeta, {
                          entity: entity.name,
                          confidence: t.labels.confidence[claim.confidence as keyof typeof t.labels.confidence]
                        })}
                        {" · "}
                        {fmt(t.canvas.detail.claimEvidence, {
                          ids: claim.evidenceIds.join(", ") || t.labels.none
                        })}
                      </small>
                    </div>
                    <span className={`tag ${claimTone(claim.status)}`}>
                      {t.labels.claimStatus[claim.status as keyof typeof t.labels.claimStatus] ?? claim.status}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty">{t.canvas.detail.noClaims}</div>
            )}
          </section>

          <section className="box">
            <div className="box-head">
              <h2>{t.canvas.detail.artifactsTitle}</h2>
              <span className="meta">{fmt(t.canvas.detail.artifactsMeta, { count: artifacts.length })}</span>
            </div>
            {artifacts.length > 0 ? (
              <div className="list">
                {artifacts.map((artifact) => (
                  <Link key={artifact.id} href="/library" className="list-row">
                    <div className="row-main">
                      <strong>{artifact.title}</strong>
                      <span>
                        {fmt(t.canvas.detail.artifactMeta, {
                          type: humanArtifactType(artifact.type, locale),
                          version: artifact.version,
                          citations: artifact.citations.length
                        })}
                      </span>
                    </div>
                    <span className={`tag ${statusTone(artifact.status)}`}>
                      {humanStatus(artifact.status, locale)}
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="empty">{t.canvas.detail.noArtifacts}</div>
            )}
          </section>
        </div>

        <div className="stack">
          <section className="box">
            <div className="box-head">
              <h2>{t.canvas.detail.evidenceTitle}</h2>
              <span className="meta">{fmt(t.canvas.detail.evidenceMeta, { count: evidence.length })}</span>
            </div>
            <div className="box-pad">
              {evidence.length > 0 ? evidence.map((item) => (
                <div key={item.id} className="evidence">
                  <div className="source">
                    {fmt(t.canvas.detail.evidenceSource, {
                      id: item.id,
                      sourceType: t.labels.sourceTypes[item.sourceType as keyof typeof t.labels.sourceTypes] ?? item.sourceType,
                      confidence: t.labels.confidence[item.confidence as keyof typeof t.labels.confidence],
                      freshness: t.labels.freshness[item.freshness as keyof typeof t.labels.freshness]
                    })}
                  </div>
                  <p><strong>{item.title}</strong><br />{item.excerpt}</p>
                  {item.sourceUrl ? (
                    <div className="source" style={{ marginTop: 6, wordBreak: "break-all" }}>
                      {item.sourceUrl}
                    </div>
                  ) : null}
                </div>
              )) : <div className="empty">{t.canvas.detail.noEvidence}</div>}
            </div>
          </section>

          <section className="box">
            <div className="box-head">
              <h2>{t.canvas.detail.runsTitle}</h2>
              <span className="meta">{fmt(t.canvas.detail.runsMeta, { count: runs.length })}</span>
            </div>
            {runs.length > 0 ? (
              <div className="list">
                {runs.map((run) => (
                  <div key={run.id} className="list-row">
                    <div className="row-main">
                      <strong>{humanCapability(run.capabilityId, locale)}</strong>
                      <span>
                        {t.labels.brainStates[run.state] ?? run.state} · {humanModel(run.model, locale)}
                      </span>
                      <small>
                        {fmt(t.canvas.detail.runMeta, { trace: run.trace.length, artifacts: run.artifacts.length })}
                        {run.approvalId ? ` · ${fmt(t.canvas.detail.runApproval, { id: run.approvalId.slice(0, 8) })}` : ""}
                      </small>
                    </div>
                    <span className={`tag ${run.state === "waiting_approval" ? "amber" : "green"}`}>
                      {t.labels.brainStates[run.state] ?? run.state}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty">{t.canvas.detail.noRuns}</div>
            )}
          </section>

          <section className="box">
            <div className="box-head">
              <h2>{t.canvas.detail.timelineTitle}</h2>
              <span className="meta">{fmt(t.canvas.detail.timelineMeta, { count: events.length })}</span>
            </div>
            <div className="box-pad">
              {events.length > 0 ? (
                <ol className="timeline">
                  {events.map((event) => (
                    <li key={event.id}>
                      <time>{formatShort(event.occurredAt, locale)}</time>
                      <strong>
                        {t.labels.eventTypes[event.eventType as keyof typeof t.labels.eventTypes] ?? event.eventType}
                      </strong>
                      <p>
                        {typeof event.payload?.summary === "string"
                          ? event.payload.summary
                          : Object.keys(event.payload ?? {}).join(", ") || "—"}
                      </p>
                    </li>
                  ))}
                </ol>
              ) : (
                <div className="empty">{t.canvas.detail.noEvents}</div>
              )}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
