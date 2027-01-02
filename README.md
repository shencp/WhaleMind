# 鲸贸通（Jingmoto Workbench）— Sprint 0 + AI 接入

> 一人外贸公司的 AI 经营容器 · v0.1 垂直切片起点
> Context, not Control. Ontology as substrate. Human as principal.

## 这是什么

本仓库目前是 **Sprint 0（Day 0–2 串行地基）** 的可运行实现，目标不是完整工作台，而是验证：

- 领域本体/契约可以落到类型化对象与数据；
- 一条真实的纵向路径可以跑通：  
  `Workspace/对象/证据/未知 → ContextPack → Capability → Artifact → L2 Approval → Trace/Event`
- 前端可以提供「Today / Object Canvas / Approval Inbox / Memory / Library」的最小真实界面；
- 所有 AI 输出有证据、未知/假设、风险与人类审批边界。
- 已接入 OHUB 模型网关与 IMA 知识库：真实模型可写开发信、知识库问答可带引用；模型失败时自动回退原 deterministic 流程。

## 快速开始

前提：Node.js 20+、npm 10+（本仓库使用 npm workspaces；Windows 下比 pnpm 链接更稳）。

```bash
npm install
# 复制 .env.example 为 .env，填入 OHUB API_KEY；本地 IMA 凭证可沿用 ~/.config/ima/
npm run dev
# 打开 http://localhost:3040
```

常用脚本：

```bash
npm run typecheck          # Web + Core 类型检查
npm test                   # node:test：seed/context/brain/approval/isolation/golden checks
npm run check              # typecheck + test
npm run build              # Next.js 生产构建
npm run contracts:export   # 从 Zod schema 导出 product/contracts.v0.1.json
```

> 受限沙箱环境：Next build 会在最后启动 `tsc` 子进程，可能被 `spawn EPERM` 拦截。
> 先运行 `npm run typecheck`，再用 `NEXT_SKIP_TYPECHECK=1 npm run build`（PowerShell：
> `$env:NEXT_SKIP_TYPECHECK='1'; npm run build`）即可。

## Sprint 0 已实现

- npm workspaces + `apps/web`（Next.js）+ `packages/core`（领域契约/Context/Brain/Store）
- `packages/core/src/ontology.ts`：Zod 契约（Workspace、Constitution、Entity、Claim、Evidence、ContextPack、BrainRun、Approval、Case 等）
- `packages/core/src/sqlite-store.ts`：`WorkbenchStore` 的 SQLite 本地 adapter，按 workspace 过滤；
- `packages/core/src/seed.ts`：匿名合成演示容器（产品、供应商、ICP、澳新客户、联系人、询盘、报价、证据、未知、案例、产物）
- `packages/core/src/context.ts`：focus-scoped ContextPack 组装 + prompt 渲染；
- `packages/core/src/capabilities/outreach-writer.ts`：deterministic reference capability（模型不可用时的兜底草稿 + L2 审批 + 跟进任务）
- `packages/core/src/brain.ts`：ContextPack → Capability → Artifact/Approval/Event/Task → BrainRun trace/state；`decideApproval()` 记录人审结果，不发送/不付款
- `packages/core/src/brain-ai.ts`：用 OHUB 模型 + IMA 资料写开发信，保留人审结构，失败自动回退
- `packages/core/src/ai/*`：OHUB 客户端、ModelGateway、模型路由/回退、结构化输出、用量账本、异步媒体
- `packages/core/src/knowledge/ima.ts`：IMA 知识库检索（MCP 正文分片优先，OpenAPI 标题降级）
- `packages/core/src/llm.ts`：早期最小模型适配接口（保留兼容）
- `apps/web` 页面：Today（Brain 简报/容器就绪度/时间线）、Canvas 索引与详情、Inbox 审批、Memory、Library、Settings（含 AI 状态）、Knowledge（IMA 问答）、Onboarding 占位
- API：`POST /api/brain/run`、`POST /api/approvals/[id]`、`/api/ai/*`、`/api/knowledge/*`
- 测试：seed/context、brain loop、approval 幂等、workspace isolation、golden checks、模型网关、IMA 检索、AI 回退

## 当前边界（务必阅读）

1. **存储是本地 SQLite**：本机没有 PostgreSQL/Docker；Sprint 0 用 Node 内置 `node:sqlite`，通过 `WorkbenchStore` 接口接入。
   生产目标是 Supabase/Postgres + RLS；当前做 application-level workspace 过滤，并有测试验证隔离，但**不是生产级 RLS**。
2. **默认会先尝试真实模型，失败回退 deterministic**：只要 `.env` 里有 OHUB `API_KEY`，开发信会经统一网关调用真实模型；没有 Key 或调用失败时退回固定规则草稿。当前仍未接真实邮件发送。
3. **不发送、不付款、不自动承诺**：L2 审批只记录批准/拒绝；Artifact 状态改变与 Event 记录，不产生外部副作用。
4. **演示数据全部为匿名合成的虚构内容**（`example.com`/`Demo` 标识），不可用于真实客户判断。
5. **UI 仍有 Sprint 0 壳**：Today/Canvas/Inbox/Memory/Library/Knowledge 可真实展示数据，但还没有完整的 Onboarding 编辑、实体 CRUD、可视化媒体工作室等。
6. **知识库使用 IMA**：通过 IMA 知识库检索正文并交给模型回答；OHUB 没有 embeddings/ASR，工作台不伪造这两类能力。正文检索依赖本机 WorkBuddy 的 IMA 授权或部署时设置的 `IMA_MCP_TOKEN`。

## 文档

- [产品总蓝图](product/v0.1_BLUEPRINT.md)
- [AI 模型接入需求](product/AI_MODEL_INTEGRATION_REQUIREMENTS.md)
- [界面中英文、通俗化用语与多巴胺改造记录](product/UI_I18N_REPORT.md)
- [AI 模型与 IMA 知识库接入实施记录](product/AI_IMPLEMENTATION_REPORT.md)
- [多巴胺毛玻璃拟态三套主题与瑞士布局/可折叠左导航记录](product/UI_THEME_REPORT.md)
- [本体 schema](product/ontology.v0.1.yaml)
- [Sprint 0 验收报告](product/SPRINT0_REPORT.md)
- [Sprint 0 Build Plan](product/v0.1_BUILD_PLAN.md)
- [并行执行与归一合拢计划](product/v0.1_PARALLEL_EXECUTION_PLAN.md)
- [产品架构：Context, not Control](notes/产品架构_AI%20Native外贸工作台_Context-not-Control.md)
- [四源本体上下文总纲](notes/本体上下文_四源合并总纲.md)

## 下一步（Sprint 1）

- Onboarding 对话/分支、可编辑 Company Brief / Constitution / Brand Guide
- 实体创建/编辑、文件导入/解析、ICP builder
- 让 seed 数据之外的 workspace 可初始化
