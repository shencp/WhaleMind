import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { ApprovalActions } from "@/components/approval-actions";
import { formatShort, humanActor, humanRisk, humanStatus, statusTone } from "@/lib/format";
import { getDictionaryForRequest } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n/template";
import { getStore, WORKSPACE_ID } from "@/lib/workbench";

export const dynamic = "force-dynamic";

export default async function InboxPage() {
  const { locale, t } = await getDictionaryForRequest();
  const store = getStore(locale);
  const approvals = store.listApprovals(WORKSPACE_ID).slice().reverse();
  const pending = approvals.filter((item) => item.status === "pending");

  return (
    <>
      <PageHeader
        kicker={t.inbox.kicker}
        title={t.inbox.title}
        subtitle={t.inbox.subtitle}
        meta={fmt(t.inbox.meta, { pending: pending.length, total: approvals.length })}
      />

      <div className="banner">{t.inbox.banner}</div>

      <div className="stack">
        {approvals.length === 0 ? (
          <section className="box">
            <div className="empty">
              {t.inbox.emptyPrefix}
              <Link href="/today" className="inline-link">{t.inbox.emptyLink}</Link>
              {t.inbox.emptySuffix}
            </div>
          </section>
        ) : null}

        {approvals.map((approval) => {
          const payload = approval.payload as Record<string, unknown>;
          const actionLabel =
            t.labels.actionTypes[approval.actionType as keyof typeof t.labels.actionTypes] ?? approval.actionType;
          const reversibility =
            t.labels.reversibility[approval.reversibility as keyof typeof t.labels.reversibility] ?? approval.reversibility;
          return (
            <section className="box" key={approval.id}>
              <div className="box-head">
                <h2>{approval.title}</h2>
                <span className={`tag ${statusTone(approval.status)}`}>
                  {humanStatus(approval.status, locale)}
                </span>
              </div>
              <div className="box-pad">
                <p className="prose" style={{ marginBottom: 12 }}>{approval.summary}</p>
                <div className="tag-row">
                  <span className="tag amber">{humanRisk(approval.riskLevel, locale)}</span>
                  <span className="tag">{actionLabel}</span>
                  <span className="tag">{reversibility}</span>
                  <span className="tag">{fmt(t.inbox.requestedBy, { by: humanActor(approval.requestedBy, locale) })}</span>
                  <span className="tag">{formatShort(approval.createdAt, locale)}</span>
                </div>

                {typeof payload.toEmail === "string" || typeof payload.subject === "string" ? (
                  <div className="evidence" style={{ marginBottom: 14 }}>
                    <div className="source">{t.inbox.draftLabel}</div>
                    <p>
                      <strong>{t.inbox.to}:</strong> {String(payload.toName ?? "")} &lt;{String(payload.toEmail ?? "")}&gt;
                      <br />
                      <strong>{t.inbox.subject}:</strong> {String(payload.subject ?? "")}
                    </p>
                    <pre className="email-preview">{String(payload.body ?? "")}</pre>
                  </div>
                ) : null}

                <div className="split" style={{ alignItems: "center" }}>
                  {approval.status === "pending" ? (
                    <ApprovalActions
                      approvalId={approval.id}
                      locale={locale}
                      labels={t.actions.approval}
                    />
                  ) : (
                    <span className="muted">
                      {fmt(t.inbox.ended, { status: humanStatus(approval.status, locale) })}
                    </span>
                  )}
                  {typeof payload.artifactId === "string" ? (
                    <Link href="/library" className="btn ghost">{t.inbox.viewArtifact}</Link>
                  ) : null}
                </div>

                {approval.decisionBy ? (
                  <div className="mono muted" style={{ marginTop: 12 }}>
                    {fmt(t.inbox.decidedBy, {
                      actor: humanActor(approval.decisionBy, locale),
                      time: formatShort(approval.decidedAt ?? undefined, locale)
                    })}
                    {approval.decisionNote ? ` · ${approval.decisionNote}` : ""}
                  </div>
                ) : null}
                {approval.evidenceIds.length > 0 ? (
                  <div className="mono muted" style={{ marginTop: 8 }}>
                    {fmt(t.inbox.evidence, { ids: approval.evidenceIds.join(" · ") })}
                  </div>
                ) : null}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
