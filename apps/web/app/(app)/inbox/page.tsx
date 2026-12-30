import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { ApprovalActions } from "@/components/approval-actions";
import { formatShort, humanStatus, statusTone } from "@/lib/format";
import { getStore, WORKSPACE_ID } from "@/lib/workbench";

export const dynamic = "force-dynamic";

export default function InboxPage() {
  const store = getStore();
  const approvals = store.listApprovals(WORKSPACE_ID).slice().reverse();
  const pending = approvals.filter((item) => item.status === "pending");

  return (
    <>
      <PageHeader
        kicker="INBOX / HUMAN AS PRINCIPAL"
        title="审批箱"
        subtitle="AI 准备动作，人保留承诺与责任。所有对外发送、报价、交期/付款承诺都应在这里被看见、被裁决、被记录。"
        meta={`${pending.length} pending · ${approvals.length} total`}
      />

      <div className="banner">
        Sprint 0 边界：这里只记录批准/拒绝，不实际发送邮件、不代签合同、不付款、不自动承诺。
        真实集成将在后续 Sprint 以显式授权接入。
      </div>

      <div className="stack">
        {approvals.length === 0 ? (
          <section className="box">
            <div className="empty">
              还没有审批动作。先在 <Link href="/today">Today</Link> 或某个联系人画布让 Brain 生成一份开发信草稿。
            </div>
          </section>
        ) : null}

        {approvals.map((approval) => {
          const payload = approval.payload as Record<string, unknown>;
          return (
            <section className="box" key={approval.id}>
              <div className="box-head">
                <h2>{approval.title}</h2>
                <span className={`tag ${statusTone(approval.status)}`}>{humanStatus(approval.status)}</span>
              </div>
              <div className="box-pad">
                <p className="prose" style={{ marginBottom: 12 }}>{approval.summary}</p>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
                  <span className="tag amber">{approval.riskLevel}</span>
                  <span className="tag">{approval.actionType}</span>
                  <span className="tag">{approval.reversibility}</span>
                  <span className="tag">requested by {approval.requestedBy}</span>
                  <span className="tag">{formatShort(approval.createdAt)}</span>
                </div>

                {typeof payload.toEmail === "string" || typeof payload.subject === "string" ? (
                  <div className="evidence" style={{ marginBottom: 14 }}>
                    <div className="source">DRAFT PAYLOAD / DEMO</div>
                    <p>
                      <strong>To:</strong> {String(payload.toName ?? "")} &lt;{String(payload.toEmail ?? "")}&gt;
                      <br />
                      <strong>Subject:</strong> {String(payload.subject ?? "")}
                    </p>
                    <pre
                      className="prose"
                      style={{
                        marginTop: 10,
                        paddingTop: 10,
                        borderTop: "1px solid var(--line)",
                        whiteSpace: "pre-wrap",
                        fontFamily: "var(--sans)",
                        fontSize: 12
                      }}
                    >
                      {String(payload.body ?? "")}
                    </pre>
                  </div>
                ) : null}

                <div className="split" style={{ alignItems: "center" }}>
                  <ApprovalActions approvalId={approval.id} status={approval.status} />
                  {typeof payload.artifactId === "string" ? (
                    <Link href="/library" className="btn ghost">查看相关产物 →</Link>
                  ) : null}
                </div>

                {approval.decisionBy ? (
                  <div className="mono muted" style={{ marginTop: 12 }}>
                    decided by {approval.decisionBy} · {formatShort(approval.decidedAt ?? undefined)}
                    {approval.decisionNote ? ` · ${approval.decisionNote}` : ""}
                  </div>
                ) : null}
                {approval.evidenceIds.length > 0 ? (
                  <div className="mono muted" style={{ marginTop: 8 }}>
                    evidence: {approval.evidenceIds.join(" · ")}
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
