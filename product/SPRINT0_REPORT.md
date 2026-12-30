# Sprint 0 验收报告

> 日期：2026-12-31（Asia/Shanghai）
> 范围：Day 0–2 串行地基 + walking skeleton + 页面壳 + 测试/构建验证
> 对应计划：`product/v0.1_BUILD_PLAN.md` Sprint 0（E0）与部分 Sprint 2/3 的最小切片

## 1. 完成结论

**Sprint 0 的交付目标已达成**：
一条真实的纵向路径可运行、可查看、可审批、可审计：

```
SQLite Workspace/Entity/Claim/Evidence/Policy/Case
  → ContextPack（焦点对象 + 关系 + 证据 + 未知/假设 + 政策 + 案例）
  → deterministic outreach_writer capability
  → Artifact（开发信草稿）
  → L2 Approval（人工审批）
  → BrainRun trace + Event 时间线 + Task 跟进
```

同时提供：
- Today / Canvas / Canvas 详情 / Inbox / Memory / Library / Settings / Onboarding 页面；
- `POST /api/brain/run` 与 `POST /api/approvals/[id]` API；
- 13 个 Node 测试（核心 13 项，0 失败）；
- 机器可读契约 `product/contracts.v0.1.json`（由 Zod schema 导出）；
- 合成演示容器「海桥工业用品（演示容器）」，含 7 个实体、6 条关系、6 条 claim、4 条证据、3 条 policy、1 个案例、2 个初始 artifact。

## 2. 已验证结果

| 检查 | 结果 |
|---|---|
| `npm run typecheck` | 通过（web + core） |
| `npm test` | 13 pass / 0 fail |
| `npm run contracts:export` | 写出 `product/contracts.v0.1.json` |
| `npm run build`（`NEXT_SKIP_TYPECHECK=1`，沙箱下跳过 Next 内部 tsc 子进程） | 编译成功，生成全部页面/API 路由 |
| `GET /today`、`/canvas`、`/canvas/contact/ent_contact`、`/inbox`、`/memory`、`/library`、`/settings`、`/onboarding` | 全部 200 |
| `POST /api/brain/run` | 200；生成 artifact + pending approval |
| `POST /api/approvals/{id}` → approved | 200；Inbox/Library 均出现“已批准”状态；无 `email_sent` 伪造事件 |
| workspace isolation 测试 | 不同 workspace 的实体互不可见 |
| golden checks | 证据引用、未知项保留、无外部副作用、trace/ContextPack 持久化 |

**实际 smoke 产物**（本机运行时写入 `apps/web/data/workbench.sqlite`，已被 gitignore）：
- 一次 `outreach_writer` run；
- 1 个 `outreach_draft` artifact；
- 1 条已批准 approval（Sprint 0 只记录批准，不实际发送）。

## 3. 工程产物

```
README.md
package.json / package-lock.json
apps/web/
  app/(app)/layout.tsx
  app/(app)/today/page.tsx
  app/(app)/canvas/page.tsx
  app/(app)/canvas/[type]/[id]/page.tsx
  app/(app)/inbox/page.tsx
  app/(app)/memory/page.tsx
  app/(app)/library/page.tsx
  app/(app)/settings/page.tsx
  app/(app)/onboarding/page.tsx
  app/api/brain/run/route.ts
  app/api/approvals/[id]/route.ts
  components/page-header.tsx
  components/run-brain-button.tsx
  components/approval-actions.tsx
  lib/workbench.ts / lib/format.ts / lib/core.ts
  app/globals.css
packages/core/
  src/ontology.ts          Zod 契约（single source of truth）
  src/store.ts             WorkbenchStore 接口
  src/sqlite-store.ts      SQLite adapter + seed
  src/seed.ts              合成演示数据
  src/context.ts           ContextPack builder + prompt renderer
  src/capabilities/outreach-writer.ts
  src/brain.ts             Brain loop / trace / approval / events
  src/llm.ts               OpenAI-compatible JSON client 抽象（Sprint 0 未接）
  scripts/export-schemas.ts
  test/*.test.ts           Node test runner tests
product/
  v0.1_BLUEPRINT.md
  ontology.v0.1.yaml
  v0.1_BUILD_PLAN.md
  v0.1_PARALLEL_EXECUTION_PLAN.md
  contracts.v0.1.json
```

## 4. 与计划的偏差（已在 README 说明）

1. **包管理器**：pnpm 11 在 Windows 上 `ERR_PNPM_SYMLINK_FAILED: Maximum call stack size exceeded`，改为 **npm workspaces**（packageManager: npm@11.12.1）；脚本已更新。
2. **本地数据库**：本机没有 PostgreSQL/Docker，Sprint 0 先用 Node 内置 **node:sqlite**；通过 `WorkbenchStore` 接口隔离，生产目标仍是 Supabase/Postgres + RLS。当前仅 application-level workspace 过滤，**不是生产级 RLS**。
3. **测试运行器**：Vitest/esbuild 在沙箱中因 `spawn EPERM` 无法启动；改用 **Node 内置 test runner**（`node:test`）+ tsc 预编译测试，规避子进程 spawn；不再依赖 vitest。
4. **模型**：`outreach_writer` 是 deterministic reference implementation，未调用真实 LLM；`llm.ts` 已提供模型适配接口，真实 LLM/搜索在 Sprint 2/3 接入。
5. **Next 构建**：受限沙箱中 Next 启动 tsc/页面 worker 子进程会被拦截；配置了 `experimental.workerThreads`、`cpus: 1`，并用 `NEXT_SKIP_TYPECHECK=1` 跳过 Next 内部 tsc（独立 `npm run typecheck` 严格通过）。正常开发机不需要该环境变量。
6. **Core 构建**：core 先 `tsc` 产出 `dist`；Web 通过 `apps/web/lib/core.ts` 相对桥接 `dist/index.js`，规避 Turbopack 对 workspace symlink/TS exports 的 Windows 解析问题。core 源码修改后需重新 `npm run build:core`（`npm run dev`/`build` 已包含）。

## 5. 未完成 / Sprint 1 开始项

- Onboarding：对话式问询、三种起点分支、文件/网页导入（目前只有占位页）
- Company Brief / Constitution / Brand Guide 可编辑与版本化
- 实体 CRUD、claim/evidence 编辑、未知项人工修正
- 真实 `web_research`、`icp_builder`
- 邮箱入口（转发/授权）、真实 LLM
- 多租户 RLS（Postgres/Supabase adapter）
- Memory 编辑/遗忘、周复盘与 Case 蒸馏
- 批量任务队列/24/7 调度（Sprint 4）

## 6. 启动与检查命令

```bash
npm install                         # 沙箱环境下用 --ignore-scripts --cache .npm-cache --prefer-offline
npm run typecheck
npm test
npm run dev                         # http://localhost:3040
# 生产：
npm run build                       # 正常环境；受限沙箱：$env:NEXT_SKIP_TYPECHECK='1'; npm run build
npm run start
# 清空本机演示状态：
# 删除 apps/web/data/workbench.sqlite 后重启，会重新 seed
```

> 演示数据全部为合成虚构内容；Sprint 0 capability 不产生任何外部发送/付款/合同副作用。
