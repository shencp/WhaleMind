import { PageHeader } from "@/components/page-header";
import { getStore, WORKSPACE_ID } from "@/lib/workbench";

export const dynamic = "force-dynamic";

export default function SettingsPage() {
  const store = getStore();
  const workspace = store.getWorkspace(WORKSPACE_ID);
  const runCount = store.listBrainRuns(WORKSPACE_ID).length;
  const llmConfigured = Boolean(process.env.LLM_API_KEY && process.env.LLM_MODEL);

  return (
    <>
      <PageHeader
        kicker="SETTINGS / LOCAL SPRINT 0"
        title="设置与运行说明"
        subtitle="先把边界说清楚：当前是 Sprint 0 本地可运行骨架，不是生产多租户云。"
        meta="adapter: node:sqlite"
      />

      <div className="banner">
        当前未连接外部数据库、模型 API 或邮件服务；所有数据保存在本机 SQLite。
        Sprint 0 的目标是验证契约、数据流、Context/Brain/Approval/Trace，不伪装生产能力。
      </div>

      <div className="grid-2">
        <section className="box">
          <div className="box-head">
            <h2>Workspace</h2>
            <span className="meta">{workspace?.status ?? "unknown"}</span>
          </div>
          <div className="box-pad">
            <dl className="kv">
              <dt>id</dt>
              <dd>{workspace?.id}</dd>
              <dt>name</dt>
              <dd>{workspace?.name}</dd>
              <dt>stage</dt>
              <dd>{workspace?.stage}</dd>
              <dt>owner</dt>
              <dd>{workspace?.ownerId}</dd>
              <dt>locale</dt>
              <dd>{workspace?.locale}</dd>
              <dt>timezone</dt>
              <dd>{workspace?.timezone}</dd>
            </dl>
          </div>
        </section>

        <section className="box">
          <div className="box-head">
            <h2>Runtime</h2>
            <span className="meta">Sprint 0</span>
          </div>
          <div className="box-pad">
            <dl className="kv">
              <dt>storage</dt>
              <dd>node:sqlite · local adapter (WorkbenchStore interface)</dd>
              <dt>model mode</dt>
              <dd>deterministic-demo（capability 为 reference implementation）</dd>
              <dt>LLM key</dt>
              <dd>{llmConfigured ? "configured (adapter not wired in Sprint 0)" : "not configured"}</dd>
              <dt>runs</dt>
              <dd>{runCount}</dd>
              <dt>external side effects</dt>
              <dd>disabled：不发送、不付款、不自动承诺</dd>
              <dt>tenant isolation</dt>
              <dd>workspace-scoped queries；Postgres+RLS 为目标适配器</dd>
            </dl>
          </div>
        </section>
      </div>

      <section className="box" style={{ marginTop: 18 }}>
        <div className="box-head">
          <h2>Sprint 0 验收与下一步</h2>
          <span className="meta">Build Plan</span>
        </div>
        <div className="box-pad">
          <p className="prose">
            ✓ 合同/本体 schema 与 JSON Schema 导出{"\n"}
            ✓ SQLite 数据表、workspace 隔离、seed 演示数据{"\n"}
            ✓ ContextPack → deterministic capability → Artifact → L2 Approval → BrainRun trace{"\n"}
            ✓ Today / Canvas / Inbox / Memory / Library 页面壳{"\n"}
            ◻ Sprint 1：Onboarding、可编辑 Company Brief / Constitution / Brand Guide{"\n"}
            ◻ Sprint 2：真实 web_research、Evidence/Claim 编辑、ICP builder{"\n"}
            ◻ Sprint 3：outreach_writer 接入 LLM、审批与邮件入口{"\n"}
            ◻ Sprint 4：quote_advisor、daily brief、memory/case distill
          </p>
          <div className="mono muted" style={{ marginTop: 12 }}>
            data adapter swap path: apps/web/lib/workbench.ts → WorkbenchStore → Supabase/Postgres adapter
          </div>
        </div>
      </section>
    </>
  );
}
