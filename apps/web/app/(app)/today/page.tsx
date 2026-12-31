import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { RunBrainButton } from "@/components/run-brain-button";
import {
  formatShort,
  humanActor,
  humanCapability,
  humanModel,
  humanRisk,
  humanStatus,
  statusTone
} from "@/lib/format";
import { getDictionaryForRequest } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n/template";
import { DEMO_FOCUS_IDS, getStore, WORKSPACE_ID } from "@/lib/workbench";

export const dynamic = "force-dynamic";

export default async function TodayPage() {
  const { locale, t } = await getDictionaryForRequest();
  const store = getStore(locale);
  const workspace = store.getWorkspace(WORKSPACE_ID);
  if (!workspace) return <div className="banner">{t.today.missingWorkspace}</div>;

  const constitution = store.getConstitution(WORKSPACE_ID);
  const entities = store.listEntities(WORKSPACE_ID);
  const claims = store.listClaims(WORKSPACE_ID);
  const evidence = store.listEvidence(WORKSPACE_ID);
  const artifacts = store.listArtifacts(WORKSPACE_ID);
  const approvals = store.listApprovals(WORKSPACE_ID);
  const tasks = store.listTasks(WORKSPACE_ID);
  const events = store.listEvents(WORKSPACE_ID).slice().reverse();
  const runs = store.listBrainRuns(WORKSPACE_ID);

  const pendingApprovals = approvals.filter((item) => item.status === "pending");
  const openTasks = tasks.filter((task) => !["done", "cancelled"].includes(task.status));
  const unknownClaims = claims.filter(
    (claim) => claim.status === "unknown" || claim.status === "assumption"
  );
  const latestRun = runs[runs.length - 1];
  const hasOutline = artifacts.some((item) => item.type === "outreach_draft");

  const nextTask = openTasks[0]?.title ?? t.today.nextTaskFallback;
  const stageLabel =
    t.labels.stages[workspace.stage as keyof typeof t.labels.stages] ?? workspace.stage;

  const progress = [
    {
      label: t.today.progress.company,
      done: Boolean(constitution?.mission),
      meta: constitution?.mission ? t.today.progress.established : t.today.progress.todo
    },
    {
      label: t.today.progress.brand,
      done: artifacts.some((item) => item.type === "brand_guide"),
      meta: artifacts.some((item) => item.type === "brand_guide")
        ? t.today.progress.approved
        : t.today.progress.toAdd
    },
    {
      label: t.today.progress.productSupplier,
      done: entities.some((e) => e.type === "product") && entities.some((e) => e.type === "supplier"),
      meta: fmt(t.today.progress.productSupplierMeta, {
        products: entities.filter((e) => e.type === "product").length,
        suppliers: entities.filter((e) => e.type === "supplier").length
      })
    },
    {
      label: t.today.progress.icp,
      done: entities.some((e) => e.type === "icp"),
      meta: entities.some((e) => e.type === "icp")
        ? t.today.progress.established
        : t.today.progress.toAdd
    },
    {
      label: t.today.progress.evidence,
      done: evidence.length > 0 && claims.some((c) => c.status === "unknown"),
      meta: fmt(t.today.progress.evidenceMeta, {
        evidence: evidence.length,
        unknown: unknownClaims.length
      })
    },
    {
      label: t.today.progress.draft,
      done: hasOutline,
      meta: hasOutline ? t.today.progress.draftReady : t.today.progress.draftMissing
    },
    {
      label: t.today.progress.approvals,
      done: approvals.length > 0,
      meta: fmt(t.today.progress.approvalMeta, { count: approvals.length })
    }
  ];

  const brainQuote =
    pendingApprovals.length > 0
      ? t.today.quotePending
      : hasOutline
        ? t.today.quoteDrafted
        : t.today.quoteEmpty;

  const contact = entities.find((e) => e.type === "contact");

  return (
    <>
      <PageHeader
        kicker={t.today.kicker}
        title={t.today.title}
        subtitle={`${workspace.name} · ${stageLabel} · ${t.today.subtitleSuffix}`}
        meta={fmt(t.today.issue, { time: formatShort(new Date().toISOString(), locale) })}
      />

      <div className="banner">{t.today.banner}</div>

      <div className="grid-2">
        <div className="stack">
          <section className="box brain-brief">
            <div className="eyebrow">{t.today.brainEyebrow}</div>
            <blockquote>{brainQuote}</blockquote>
            <div className="brief-points">
              <div className="brief-point">
                <b>{t.today.pointDecisionTitle}</b>
                <span>
                  {pendingApprovals.length > 0
                    ? fmt(t.today.pointDecisionPending, { count: pendingApprovals.length })
                    : t.today.pointDecisionEmpty}
                </span>
              </div>
              <div className="brief-point">
                <b>{t.today.pointAssumptionTitle}</b>
                <span>{fmt(t.today.pointAssumptionBody, { count: unknownClaims.length })}</span>
              </div>
              <div className="brief-point">
                <b>{t.today.pointNextTitle}</b>
                <span>{nextTask}</span>
              </div>
            </div>
            <div className="brain-actions">
              <RunBrainButton
                workspaceId={WORKSPACE_ID}
                focusEntityIds={DEMO_FOCUS_IDS}
                locale={locale}
                label={t.today.runBrain}
                runningLabel={t.actions.runBrain.running}
                errorLabel={t.actions.runBrain.error}
              />
              <Link
                className="btn"
                href={`/canvas/${contact?.type ?? "contact"}/${contact?.id ?? "ent_contact"}`}
              >
                {t.today.openAlexCanvas}
              </Link>
            </div>
            {latestRun ? (
              <div className="mono muted" style={{ marginTop: 14 }}>
                {fmt(t.today.lastRun, {
                  capability: humanCapability(latestRun.capabilityId, locale),
                  state: t.labels.brainStates[latestRun.state] ?? latestRun.state,
                  model: humanModel(latestRun.model, locale),
                  artifacts: latestRun.artifacts.length,
                  trace: latestRun.trace.length
                })}
              </div>
            ) : (
              <div className="mono muted" style={{ marginTop: 14 }}>
                {t.today.noRun}
              </div>
            )}
          </section>

          <section className="box">
            <div className="box-head">
              <h2>{t.today.approvalsTitle}</h2>
              <span className="meta">{t.today.approvalsMeta}</span>
            </div>
            {pendingApprovals.length > 0 ? (
              <div className="list">
                {pendingApprovals.map((approval) => (
                  <Link key={approval.id} href="/inbox" className="list-row">
                    <div className="row-main">
                      <strong>{approval.title}</strong>
                      <span>{approval.summary}</span>
                      <small>
                        {humanRisk(approval.riskLevel, locale)} · {t.labels.actionTypes[approval.actionType as keyof typeof t.labels.actionTypes] ?? approval.actionType} · {formatShort(approval.createdAt, locale)}
                      </small>
                    </div>
                    <span className={`tag ${statusTone(approval.status)}`}>
                      {humanStatus(approval.status, locale)}
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="empty">{t.today.approvalsEmpty}</div>
            )}
          </section>

          <section className="box">
            <div className="box-head">
              <h2>{t.today.tasksTitle}</h2>
              <span className="meta">{fmt(t.today.tasksOpen, { count: openTasks.length })}</span>
            </div>
            {openTasks.length > 0 ? (
              <div className="list">
                {openTasks.map((task) => (
                  <div key={task.id} className="list-row">
                    <div className="row-main">
                      <strong>{task.title}</strong>
                      <span>{task.description}</span>
                      <small>
                        {task.dueAt ?? "—"} · {humanActor(task.owner, locale)} · {humanCapability(task.capabilityId ?? "manual", locale)}
                      </small>
                    </div>
                    <span className={`tag ${statusTone(task.status)}`}>
                      {humanStatus(task.status, locale)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty">{t.today.tasksEmpty}</div>
            )}
          </section>
        </div>

        <div className="stack">
          <section className="box">
            <div className="box-head">
              <h2>{t.today.progressTitle}</h2>
              <span className="meta">
                {Math.round((progress.filter((p) => p.done).length / progress.length) * 100)}%
              </span>
            </div>
            <div className="container-progress">
              {progress.map((item) => (
                <div className="progress-row" key={item.label}>
                  <span className={`progress-dot ${item.done ? "done" : ""}`} />
                  <span>{item.label}</span>
                  <span>{item.meta}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="box">
            <div className="box-head">
              <h2>{t.today.recentTitle}</h2>
              <span className="meta">{t.today.recentMeta}</span>
            </div>
            <div className="box-pad">
              <ol className="timeline">
                {events.slice(0, 6).map((event) => (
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
            </div>
          </section>

          <section className="box">
            <div className="box-head">
              <h2>{t.today.brainNoteTitle}</h2>
              <span className="meta">{t.today.brainNoteMeta}</span>
            </div>
            <div className="box-pad" style={{ paddingTop: 10 }}>
              <p className="prose muted" style={{ fontSize: 13 }}>
                {t.today.brainNoteBody}
              </p>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
