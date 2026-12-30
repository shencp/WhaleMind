import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { RunBrainButton } from "@/components/run-brain-button";
import { formatShort, humanStatus, statusTone } from "@/lib/format";
import { DEMO_FOCUS_IDS, getStore, WORKSPACE_ID } from "@/lib/workbench";

export const dynamic = "force-dynamic";

export default function TodayPage() {
  const store = getStore();
  const workspace = store.getWorkspace(WORKSPACE_ID);
  if (!workspace) return <div className="banner">演示工作区不存在。请重新初始化 seed。</div>;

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

  const nextTask = openTasks[0]?.title ?? "让 Brain 生成第一封开发信草稿";

  const progress = [
    {
      label: "公司定位 / Constitution",
      done: Boolean(constitution?.mission),
      meta: constitution?.mission ? "已建立" : "待完成"
    },
    {
      label: "Brand Guide",
      done: artifacts.some((item) => item.type === "brand_guide"),
      meta: artifacts.some((item) => item.type === "brand_guide") ? "已批准" : "待补"
    },
    {
      label: "Product / Supplier Card",
      done: entities.some((e) => e.type === "product") && entities.some((e) => e.type === "supplier"),
      meta: `${entities.filter((e) => e.type === "product").length} 产品 · ${entities.filter((e) => e.type === "supplier").length} 供应商`
    },
    {
      label: "ICP / 目标客户画像",
      done: entities.some((e) => e.type === "icp"),
      meta: entities.some((e) => e.type === "icp") ? "已建立" : "待补"
    },
    {
      label: "证据与未知项",
      done: evidence.length > 0 && claims.some((c) => c.status === "unknown"),
      meta: `${evidence.length} 证据 · ${unknownClaims.length} 待确认`
    },
    {
      label: "首封开发信草稿",
      done: hasOutline,
      meta: hasOutline ? "已生成，待裁决" : "尚未生成"
    },
    { label: "审批 / 审计记录", done: approvals.length > 0, meta: `${approvals.length} 条审批记录` }
  ];

  const brainQuote =
    pendingApprovals.length > 0
      ? "一封开发信草稿已备好，正等你裁决。批准前，它不会离开容器。"
      : hasOutline
        ? "草稿已经留痕；下一步是跟进、补未知，或者换一个更值得的联系人。"
        : "容器底座已经就绪。下一步：让 Brain 基于证据生成第一封开发信草稿。";

  return (
    <>
      <PageHeader
        kicker="TODAY / BRAIN BRIEF"
        title="早上好，主理人。"
        subtitle={`${workspace.name} · ${workspace.stage} · 这里展示的是同一个容器里的真实状态，不是演示幻灯片。`}
        meta={`ISSUE 001 · ${formatShort(new Date().toISOString())}`}
      />

      <div className="banner">
        Sprint 0 walking skeleton：本地 SQLite adapter + deterministic reference capability；
        尚未接入真实 LLM / 外部邮件发送。所有对外动作都需要人工批准。
      </div>

      <div className="grid-2">
        <div className="stack">
          <section className="box brain-brief">
            <div className="eyebrow">BRAIN BRIEF / 当前最重要的事</div>
            <blockquote>{brainQuote}</blockquote>
            <div className="brief-points">
              <div className="brief-point">
                <b>待你裁决</b>
                <span>
                  {pendingApprovals.length > 0
                    ? `${pendingApprovals.length} 个动作等待审批；批准仅记录决策，不实际发送。`
                    : "暂无待审批动作。可以让 Brain 先准备一封草稿。"}
                </span>
              </div>
              <div className="brief-point">
                <b>待验证假设</b>
                <span>{unknownClaims.length} 条 unknown / assumption 仍在上下文里，没有被当作事实。</span>
              </div>
              <div className="brief-point">
                <b>下一个动作</b>
                <span>{nextTask}</span>
              </div>
            </div>
            <div style={{ marginTop: 16, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              <RunBrainButton
                workspaceId={WORKSPACE_ID}
                focusEntityIds={DEMO_FOCUS_IDS}
                label="让 Brain 跑一次 Sprint 0 开发信切片"
              />
              <Link className="btn" href={`/canvas/${entities.find((e) => e.type === "contact")?.type ?? "contact"}/${entities.find((e) => e.type === "contact")?.id ?? "ent_contact"}`}>
                打开 Alex 的对象画布
              </Link>
            </div>
            {latestRun ? (
              <div className="mono muted" style={{ marginTop: 12 }}>
                last run: {latestRun.capabilityId} · {latestRun.state} · {latestRun.model} ·
                {" "}{latestRun.artifacts.length} artifact · {latestRun.trace.length} trace states
              </div>
            ) : (
              <div className="mono muted" style={{ marginTop: 12 }}>
                no BrainRun yet — 点击上方按钮生成第一条 trace。
              </div>
            )}
          </section>

          <section className="box">
            <div className="box-head">
              <h2>待你裁决</h2>
              <span className="meta">Approval Inbox</span>
            </div>
            {pendingApprovals.length > 0 ? (
              <div className="list">
                {pendingApprovals.map((approval) => (
                  <Link key={approval.id} href="/inbox" className="list-row">
                    <div className="row-main">
                      <strong>{approval.title}</strong>
                      <span>{approval.summary}</span>
                      <small>
                        {approval.riskLevel} · {approval.actionType} · {formatShort(approval.createdAt)}
                      </small>
                    </div>
                    <span className="tag amber">待审批</span>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="empty">目前没有待审批动作。Brain 不会自行发邮件、报价或承诺。</div>
            )}
          </section>

          <section className="box">
            <div className="box-head">
              <h2>下一步任务</h2>
              <span className="meta">{openTasks.length} open</span>
            </div>
            {openTasks.length > 0 ? (
              <div className="list">
                {openTasks.map((task) => (
                  <div key={task.id} className="list-row">
                    <div className="row-main">
                      <strong>{task.title}</strong>
                      <span>{task.description}</span>
                      <small>
                        due {task.dueAt ?? "—"} · owner {task.owner} · {task.capabilityId ?? "manual"}
                      </small>
                    </div>
                    <span className={`tag ${statusTone(task.status)}`}>{humanStatus(task.status)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty">暂无待办任务。</div>
            )}
          </section>
        </div>

        <div className="stack">
          <section className="box">
            <div className="box-head">
              <h2>容器就绪度</h2>
              <span className="meta">{Math.round((progress.filter((p) => p.done).length / progress.length) * 100)}%</span>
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
              <h2>最近发生</h2>
              <span className="meta">Timeline</span>
            </div>
            <div className="box-pad">
              <ol className="timeline">
                {events.slice(0, 6).map((event) => (
                  <li key={event.id}>
                    <time>{formatShort(event.occurredAt)}</time>
                    <strong>{event.eventType}</strong>
                    <p>
                      {typeof event.payload?.summary === "string"
                        ? event.payload.summary
                        : Object.keys(event.payload ?? {}).join(", ") || "event recorded"}
                    </p>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          <section className="box">
            <div className="box-head">
              <h2>Brain 工作说明</h2>
              <span className="meta">Context, not Control</span>
            </div>
            <div className="box-pad" style={{ paddingTop: 10 }}>
              <p className="prose muted" style={{ fontSize: 11.5 }}>
                Sprint 0 只验证一条纵向切片：对象/证据/未知 → ContextPack → deterministic capability →
                Artifact → L2 审批 → Trace。Brain 不发布、不群发、不承诺；下一步 Sprint 1 才接入
                Onboarding 与可编辑的 Company Brief / Constitution。
              </p>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
