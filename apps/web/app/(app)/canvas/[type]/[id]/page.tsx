import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { RunBrainButton } from "@/components/run-brain-button";
import { formatShort, humanEntityType, humanStatus, statusTone } from "@/lib/format";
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
  const store = getStore();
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

  return (
    <>
      <PageHeader
        kicker={`CANVAS / ${humanEntityType(entity.type).toUpperCase()}`}
        title={entity.name}
        subtitle={entity.summary}
        meta={`${entity.id} · confidence ${entity.confidence} · v${entity.version}`}
      />

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 18, alignItems: "center" }}>
        <Link href="/canvas" className="btn">← 返回对象画布</Link>
        <span className={`tag ${statusTone(entity.status)}`}>{humanStatus(entity.status)}</span>
        <span className="tag blue">{humanEntityType(entity.type)}</span>
        <span className="tag">{entity.evidenceIds.length} evidence</span>
        {entity.type === "contact" ? (
          <RunBrainButton workspaceId={WORKSPACE_ID} focusEntityIds={focusIds} />
        ) : null}
        {approvals.length > 0 ? <Link href="/inbox" className="btn">有 {approvals.length} 个待审批动作 →</Link> : null}
      </div>

      <div className="detail-grid">
        <div className="stack">
          <section className="box">
            <div className="box-head">
              <h2>对象事实与属性</h2>
              <span className="meta">OBJECT / FACTS</span>
            </div>
            <div className="box-pad">
              <dl className="kv">
                {Object.entries(entity.attributes).map(([key, value]) => (
                  <div key={key} style={{ display: "contents" }}>
                    <dt>{key}</dt>
                    <dd>{display(value)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>

          <section className="box">
            <div className="box-head">
              <h2>关系</h2>
              <span className="meta">{relations.length} links</span>
            </div>
            {relations.length > 0 ? (
              <div className="list">
                {relations.map((relation) => {
                  const otherId = relation.fromId === entity.id ? relation.toId : relation.fromId;
                  const other = entityById.get(otherId);
                  return (
                    <div key={relation.id} className="list-row">
                      <div className="row-main">
                        <strong>{relation.type}</strong>
                        <span>
                          {relation.fromId === entity.id ? "当前对象 → " : "← 当前对象"}
                          {other ? (
                            <Link href={`/canvas/${other.type}/${other.id}`} style={{ color: "var(--green)" }}>
                              {other.name}
                            </Link>
                          ) : (
                            otherId
                          )}
                        </span>
                        <small>{relation.label ?? ""} · evidence {relation.evidenceIds.join(", ") || "—"}</small>
                      </div>
                      <span className="tag">{relation.confidence}</span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="empty">还没有关系。</div>
            )}
          </section>

          <section className="box">
            <div className="box-head">
              <h2>主张、假设与未知</h2>
              <span className="meta">{claims.length} claims</span>
            </div>
            {claims.length > 0 ? (
              <div className="list">
                {claims.map((claim) => (
                  <div key={claim.id} className="list-row">
                    <div className="row-main">
                      <strong>{claim.predicate}</strong>
                      <span>{display(claim.value) || "待确认"}</span>
                      <small>
                        confidence {claim.confidence} · evidence {claim.evidenceIds.join(", ") || "none"}
                      </small>
                    </div>
                    <span className={`tag ${claimTone(claim.status)}`}>{claim.status}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty">还没有主张。未知本身也是上下文的一部分，应该被记录。</div>
            )}
          </section>

          <section className="box">
            <div className="box-head">
              <h2>产物</h2>
              <span className="meta">{artifacts.length} artifacts</span>
            </div>
            {artifacts.length > 0 ? (
              <div className="list">
                {artifacts.map((artifact) => (
                  <Link key={artifact.id} href="/library" className="list-row">
                    <div className="row-main">
                      <strong>{artifact.title}</strong>
                      <span>{artifact.type} · v{artifact.version} · {artifact.citations.length} citations</span>
                    </div>
                    <span className={`tag ${statusTone(artifact.status)}`}>{humanStatus(artifact.status)}</span>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="empty">对象还没有产物。试试让 Brain 生成一份。</div>
            )}
          </section>
        </div>

        <div className="stack">
          <section className="box">
            <div className="box-head">
              <h2>证据与来源</h2>
              <span className="meta">{evidence.length} evidence</span>
            </div>
            <div className="box-pad">
              {evidence.length > 0 ? evidence.map((item) => (
                <div key={item.id} className="evidence">
                  <div className="source">
                    {item.id} · {item.sourceType} · {item.confidence} · {item.freshness}
                  </div>
                  <p><strong>{item.title}</strong><br />{item.excerpt}</p>
                  {item.sourceUrl ? (
                    <div className="source" style={{ marginTop: 6, wordBreak: "break-all" }}>
                      {item.sourceUrl}
                    </div>
                  ) : null}
                </div>
              )) : <div className="empty">暂无证据。没有证据的主张只能标为假设/未知。</div>}
            </div>
          </section>

          <section className="box">
            <div className="box-head">
              <h2>Brain 运行</h2>
              <span className="meta">{runs.length} latest</span>
            </div>
            {runs.length > 0 ? (
              <div className="list">
                {runs.map((run) => (
                  <div key={run.id} className="list-row">
                    <div className="row-main">
                      <strong>{run.capabilityId}</strong>
                      <span>{run.state} · {run.model}</span>
                      <small>
                        {run.trace.length} trace · {run.artifacts.length} artifact
                        {run.approvalId ? ` · approval ${run.approvalId.slice(0, 8)}…` : ""}
                      </small>
                    </div>
                    <span className={`tag ${run.state === "waiting_approval" ? "amber" : "green"}`}>{run.state}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty">还没有 Brain 运行。点击上方按钮，让 Brain 工作一次。</div>
            )}
          </section>

          <section className="box">
            <div className="box-head">
              <h2>对象时间线</h2>
              <span className="meta">{events.length} events</span>
            </div>
            <div className="box-pad">
              {events.length > 0 ? (
                <ol className="timeline">
                  {events.map((event) => (
                    <li key={event.id}>
                      <time>{formatShort(event.occurredAt)}</time>
                      <strong>{event.eventType}</strong>
                      <p>
                        {typeof event.payload?.summary === "string"
                          ? event.payload.summary
                          : Object.keys(event.payload ?? {}).join(", ") || "event"}
                      </p>
                    </li>
                  ))}
                </ol>
              ) : (
                <div className="empty">暂无事件。</div>
              )}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
