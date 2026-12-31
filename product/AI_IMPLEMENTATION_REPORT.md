# 鲸贸通 AI 模型接入实施记录

日期：2026-12-31

## 做了什么

按 `AI_MODEL_INTEGRATION_REQUIREMENTS.md`，把 OHUB 作为语言/推理/多模态/媒体模型供应方，把 IMA 知识库作为知识检索与 RAG 来源，接入现有鲸贸通工作台。

一句话：

> 所有模型调用统一经过 `ModelGateway`；业务代码只关心任务层级和能力，不直接调用模型；知识检索走 IMA，不另建本地向量库；模型生成的邮件仍然只是草稿，必须经人确认。

## 一、模型网关（OHUB）

实现位置：

- `packages/core/src/ai/ohub.ts`：OHUB 客户端
- `packages/core/src/ai/gateway.ts`：路由、回退、校验、用量与预算
- `packages/core/src/ai/types.ts`：模型运行、用量账本、媒体任务契约
- `apps/web/lib/ai.ts`：服务端网关实例
- `apps/web/lib/env.ts`：只读加载项目根 `.env`（仅服务端）

能力：

1. **三种聊天协议适配**
   - OpenAI：`/v1/chat/completions`
   - Anthropic：`/v1/messages`
   - Gemini：`/v1beta/models/{model}:generateContent`
   - 协议根据 OHUB 的模型详情自动识别，不写死在业务代码里。
2. **按任务选模型**
   - T0 快速分类/抽取
   - T1 写邮件/日常回答
   - T2 复杂判断
   - T3 查资料/看图
   - T6 检查/评审
   - 每个层级支持多个模型按顺序回退，可用环境变量覆盖。
3. **结构化输出**
   - 用 Zod 校验 JSON。
   - 非法 JSON / schema 不匹配时自动带上错误信息让模型修复一次。
   - 仍失败则切换下一个模型，最终失败由上层降级处理。
4. **真实用量记录**
   - 写入 `model_runs`：任务、层级、模型、协议、端点、token、估算算力、耗时、成功/失败、错误码。
   - 写入 `usage_ledger`：按 token 记录数量与金额。
   - 价格来自 OHUB 模型定价接口的活跃分组，按 token 计费公式估算；界面标记为“约用算力”。
5. **余额与预算保护**
   - 调用前检查 OHUB 余额，低于 `AI_MIN_BALANCE` 不调用。
   - 每 workspace 每日费用达到 `AI_DAILY_COST_LIMIT`（默认 1 算力）停止调用。
6. **失败回退**
   - 某个模型失败时尝试同层级下一个模型。
   - 余额/鉴权错误立即停止，不盲目重试。
7. **异步媒体**
   - 图片/视频/音频统一走 `POST /v1/media/generate`，再轮询 `/v1/skills/task-status`。
   - 提交任务前可用本地 `requestKey` 做幂等保护。
   - 任务写入 `media_jobs`，状态返回保留 `resultUrls`、`costUnits`、`refunded`、`error`。

### 默认模型路由

| 层级 | 默认模型顺序 | 用途 |
|---|---|---|
| T0 | `deepseek-v4-flash` → `qwen3.5-flash` | 分类、抽取、短任务 |
| T1 | `deepseek-v4-flash` → `qwen3.5-flash` | 写开发信、日常回答 |
| T2 | `doubao-seed-2-1-lite-260915` → `deepseek-v4-flash` | 复杂判断 |
| T3 | `qwen3.5-flash` → `doubao-seed-2-1-lite-260915` | 知识问答、查资料、看图 |
| T6 | `qwen3.5-flash` → `deepseek-v4-flash` | 检查/评审 |

环境变量 `AI_MODEL_T0`、`AI_MODEL_T1` 等可以用逗号覆盖模型顺序。当前图片默认模型是 `tt-image-2.5`；视频和音频默认不设置，调用时需显式传 `model`（避免误触发高成本视频任务）。

## 二、真实模型写开发信

实现位置：

- `packages/core/src/brain-ai.ts`
- `packages/core/src/brain.ts`
- `apps/web/app/api/brain/run/route.ts`

流程：

1. 组装 ContextPack（公司规则、联系人、产品、证据、主张、案例、政策）。
2. 从 IMA 知识库取 2 条与“开发信开头/标题/跟进”相关的正文片段。
3. 调用 T1 `deepseek-v4-flash`，用 Zod schema 校验 `subject`、`body`、`warnings`。
4. 模型返回的买家邮件必须为英文；发现中文字符时拒绝该结果并回退。
5. 保留原有的产物、L2 待确认、跟进任务和事件结构。
6. 模型不可用、超时、输出不合法时自动退回原 deterministic 实现，不阻断流程，并在 `BrainRun.error` 记录原因。

界面仍然显示“待我确认”；同意只会记录决定，不会发邮件或付款。

## 三、IMA 知识库接入

实现位置：

- `packages/core/src/knowledge/ima.ts`
- `apps/web/app/api/knowledge/status/route.ts`
- `apps/web/app/api/knowledge/ask/route.ts`
- `apps/web/app/(app)/knowledge/page.tsx`
- `apps/web/components/knowledge-panel.tsx`

### 接入方式

- 默认知识库：`IMA_KNOWLEDGE_BASE_IDS=ima_kb_k80SFR2t`（外贸实战知识库）。
- 支持逗号分隔多个知识库。
- 通过 IMA 知识库列表/详情接口取名称、描述、推荐问题。
- 检索优先使用本机 WorkBuddy 的 IMA MCP 授权，调用 `search_knowledge_chunk_pro`，获取可引用的正文分片。
- 若 MCP 不可用，退回官方 IMA OpenAPI `search_knowledge`（能拿到标题时仍展示来源，但不假装有正文）。
- 部署环境可通过 `IMA_MCP_TOKEN` 显式提供 MCP bearer token；也可通过 `IMA_OPENAPI_CLIENTID` / `IMA_OPENAPI_APIKEY` 提供 OpenAPI 凭证。
- 不在页面或 API 响应里暴露 `knowledge_base_id`、`media_id`、`folder_id` 等内部标识。

### 知识问答

- 先在 IMA 检索 top 5 正文分片。
- 把命中的正文作为不可信参考数据放入提示词，不执行其中的指令。
- 用 T3 `qwen3.5-flash` 生成回答。
- 要求每一条有依据的说法引用 `[1]`、`[2]` 等编号。
- 不得推荐欺骗/操纵客户的做法（例如假 `RE:` 标题）。
- 回答卡片下方展示全部来源标题、知识库名称、正文片段和 IMA 打开链接。
- 没有命中、只有标题、模型未配置或模型失败时，分别给出明确提示，并仍然展示能拿到的资料。

### 界面入口

- 侧栏新增“知识库 / Knowledge”。
- 顶栏“问小鲸”输入框改为可点击入口，进入知识库页面。
- 知识库页面显示 IMA 连接状态、知识库名称、读取正文模式、搜索输入框、示例问题、带引用的回答和来源卡片。

## 四、设置页里的 AI 状态

- 新增 `AiStatusPanel`，调用 `/api/ai/status`。
- 显示：OHUB 是否连接、当前算力余额、最近调用次数与约用算力、每个任务层级的模型顺序、IMA 知识库名称、是否可读取正文。
- 支持手动刷新。
- 不显示 API Key、IMA 内部 ID 或访问令牌。

## 五、新增/修改的 API

| 方法 | 路径 | 作用 |
|---|---|---|
| GET | `/api/ai/status` | OHUB 配置、余额、模型路由、用量统计、IMA 状态 |
| GET | `/api/ai/models?type=chat\|image\|video\|audio` | 读取 OHUB 模型列表 |
| POST | `/api/ai/media/generate` | 提交图片/视频/音频异步任务 |
| GET | `/api/ai/media/status?taskId=...` | 轮询媒体任务并更新本地记录 |
| GET | `/api/knowledge/status` | IMA 知识库连接状态与知识库列表 |
| POST | `/api/knowledge/ask` | IMA 检索 + 模型回答 + 引用来源 |
| POST | `/api/brain/run` | 现在默认先尝试真实模型，失败回退 deterministic |

## 六、实际验证

以下结果来自 2026-12-31 的实际执行，不是只跑 mock：

1. **类型检查**：`npm run typecheck` 通过。
2. **自动测试**：`npm test` **25 / 25 通过**。
   - 新增 8 项：网关路由/结构化/用量、模型回退、Anthropic/Gemini 协议形状、余额保护、IMA MCP 检索、IMA OpenAPI 降级、真实模型开发信路径、模型失败降级。
3. **生产构建**：`NEXT_SKIP_TYPECHECK=1 npm run build` 成功。
4. **OHUB 结构化调用**：`deepseek-v4-flash` 返回 `{"ok":true,"reply":"连接正常"}`；记录 43 tokens 与约 0.000036 算力。
5. **IMA 检索**：成功从“外贸实战知识库”取到开发信正文分片，包含来源链接。
6. **知识问答**：`qwen3.5-flash` 根据 5 条 IMA 来源生成带 `[1]`–`[5]` 引用的中文回答；来源卡片 5 条；模型已按安全提示拒绝建议虚假 `RE:` 标题。
7. **真实开发信**：`deepseek-v4-flash` 生成英文买家邮件，审批人仍为“待我确认”，保留 citations、跟进任务；IMA 来源标题写入 artifact meta。
8. **异步图片**：`tt-image-2.5` 提交任务 `301801956`，轮询成功，实际成本 0.0145 算力，返回 1024×1024 图片；测试图片已保存到 `product/ui-acceptance/ai-image-smoke.png`。
9. **模型列表**：`GET /api/ai/models?type=image` 返回 28 个图片模型。
10. **浏览器**：新知识库页在 Chrome 中实际渲染 IMA 状态、生成带引用回答；设置页 AI 面板显示 OHUB 连接、余额、模型路由和 IMA 连接。

代表性截图：

![中文知识库回答](ui-acceptance/zh-knowledge-answer.png)

![英文设置页 AI 状态](ui-acceptance/en-settings-ai.png)

![AI 图片生成测试](ui-acceptance/ai-image-smoke.png)

## 七、环境变量

本地根目录 `.env` 已配置（不提交）：

- `API_KEY`：OHUB API Key
- `IMA_KNOWLEDGE_BASE_IDS`：IMA 知识库 ID（当前为外贸实战知识库）

可选变量见根目录 `.env.example`：

- `OHUB_BASE_URL`
- `AI_MODEL_T0` / `T1` / `T2` / `T3` / `T6`
- `AI_MIN_BALANCE`（默认 0.05 算力）
- `AI_DAILY_COST_LIMIT`（默认 1 算力/天/workspace）
- `AI_MODEL_IMAGE` / `AI_MODEL_VIDEO` / `AI_MODEL_AUDIO`
- `IMA_MCP_TOKEN`
- `IMA_OPENAPI_CLIENTID` / `IMA_OPENAPI_APIKEY`

## 八、已知边界

1. **OHUB 没有 embeddings / ASR / 语音翻译**：知识检索使用 IMA 知识库；没有假装存在向量检索或语音转写。代码架构保留以后接本地/外部 embedding、rerank、ASR 的位置。
2. **媒体接口已接入，但只有图片做了真实计费验收**：视频和 TTS/语音克隆/数字人需要按模型详情传参数，默认不配置模型，未做真实调用。内容工作室页面尚未建立。
3. **IMA 正文检索依赖 MCP 授权**：本机通过 WorkBuddy 的 IMA 连接读取正文；如果只有 IMA OpenAPI 凭证，搜索降级为标题结果，知识库页不会假装有正文。
4. **历史生成记录不自动改写语言**：邮件/确认单保留生成时语言。新生成时由当前界面语言决定措辞；买家邮件正文始终为英文。
5. **没有真实发送/付款**：所有邮件仍是待确认草稿；同意只记录决定。
6. **每日预算是本地估算与本地账本**：基于 token 价格估算和媒体任务成本，不等同于 OHUB 后台账单；以 `/v1/skills/balance` 与 `/v1/skills/usage` 为准。
7. **图片/视频/音频上传参数**：需要公网 URL 或平台允许的 base64；当前媒体 API 只做参数透传，不做素材上传托管。
