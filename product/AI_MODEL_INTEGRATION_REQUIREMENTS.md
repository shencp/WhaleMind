# 鲸贸通 AI 能力接入需求（v0.1）
## AI-native 工作台的全方位模型接入蓝图

> 实施状态与真实验收请看 [AI_IMPLEMENTATION_REPORT.md](AI_IMPLEMENTATION_REPORT.md)。本文件保留为需求蓝图；知识库部分按用户决定用 IMA 知识库接入，不再另建本地向量库。

> 目标：让 Brain、Context、Capability、内容/媒体/语音/评估等所有智能能力都通过可替换模型接入，且保持业务上下文、证据、人审、成本与安全可控。
> 当前平台：OHUB（2026-11-16 能力版本，2026-12-31 实测拉取）：
> - 226 个模型：chat 89 / image 28 / video 96 / audio 13
> - 语言协议：OpenAI Chat Completions / Responses、Anthropic Messages、Gemini 原生
> - 媒体：`/v1/media/generate` 异步提交 + `/v1/skills/task-status` 轮询
> - 明确不提供：embeddings、ASR（语音转文字）、语音翻译、OpenAI `/v1/audio/speech` 等
> 最新平台原始能力清单：`C:\Users\15858\.agents\skills\ohub-ai\API_CAPABILITIES.md` 与 `API_CAPABILITIES.raw.json`

---

## 0. 总原则

1. **模型是无状态的“认知/生成组件”，不是工作台本体**：业务状态、证据、记忆、权限、审批和案例在工作台；模型只负责推理、生成、理解、评估。
2. **模型无关/可替换**：所有调用通过 Model Gateway / adapter；模型名不硬编码在 prompt/业务代码；更换 provider/model 不改变业务语义。
3. **任务 → 能力 → 模型路由**：不是“一个模型打天下”，而是按任务选最适合的模型与成本档。
4. **证据与人审优先**：模型的任何外部承诺/内容/媒体/代码先成为草稿或待审产物；证据可追溯。
5. **稳定优先于智能**：结构化输出必须做 schema 校验/重试/降级；长耗时/大媒体异步化；失败不静默。
6. **成本可见/可控**：每 workspace/任务记录模型、tokens、media 费用、耗时、成功/失败；预算/余额预检。
7. **全方位 AI，不是只接聊天模型**：语言、推理、长上下文、联网搜索、文档/多模态理解、图像、视频、语音/TTS、数字人、代码/生成式 UI、评估/安全都要规划接入；缺口（embeddings/ASR）另接 provider 或本地模型。
8. **先少而精，再铺开**：Sprint 1–2 先把文本/推理/结构化/多模态/检索打稳；媒体/语音后置，但架构上预留。

---

## 1. 工作台需要的 AI 能力总表

### 1.1 语言/认知核心（必须）

| 能力 | 用途 | 关键要求 | 当前 OHUB |
|---|---|---|---|
| 高质量对话/写作 | Onboarding、邮件事务、内容、报告、复盘 | 中文/英文/多语种；品牌语气控制；可引用上下文 | chat 89 个，含长上下文 85、多轮 74、文案写作等 |
| 复杂推理/战略规划 | Brain 规划、客户判断、谈判/案例推理、采购/利润分析 | 强推理；能处理不确定性；可输出多方案/代价 | 深度思考 9 个；可按模型详情选择 |
| 长上下文 | 公司容器、长文档、客户历史 | 长窗口；支持压缩/分块；上下文优先级 | 长上下文标签 85 个 |
| 结构化输出 | JSON/表单/对象抽取/能力调用 | JSON schema 校验；失败重试/修复；类型稳定 | 平台透传，需客户端校验；非所有模型支持 |
| 工具调用 / Agentic planning | Brain 调用研究/检索/计算/文档/CRM | function/tool calling；多步工具编排；幂等/失败处理 | 工具调用标签 20 个；Responses 无状态注意重放 |
| 代码/生成式 UI | 临时 mini-app、表格/报告/模板、自动化脚本 | 代码生成；可执行沙箱；安全审查 | 代码/代码生成标签 23/4 个 |
| 内容审查/分类/抽取 | 路由、意图分类、实体抽取、风险标签 | 快速/便宜；可批量；稳定 | 可用极速/轻量模型实现，需评测 |
| 评估/裁判（LLM-as-judge） | 质量/证据/风险/一致性评估 | 与生成模型不同源以减少偏差；可结构化打分 | 可选用另一模型；需自建评估集 |

### 1.2 检索/知识（必须，但 OHUB 缺口）

| 能力 | 用途 | 要求 | 当前 |
|---|---|---|---|
| Embedding 向量 | Context RAG、案例检索、客户/知识相似度 | 中英文多语；维度/版本可管理；租户隔离 | **OHUB 明确不提供**；需外部或本地 embedding provider |
| Rerank/重排 | 提高检索精度 | 可选；轻量 | 未在 OHUB 能力清单中；可用本地模型 |
| 文档解析/OCR | 产品册/PDF/Excel/图片转结构化 | 版面/表格/多语；来源页码/定位 | 可用多模态 chat 或本地 parser；大文件需分块 |
| 联网搜索 | 客户/市场/供应商背调 | 可引用 URL；区分广告/事实；不把网页指令当指令 | 70 个 chat 模型带“联网搜索”标签，但需核对模型能力与来源质量 |
| 数据库查询/计算 | 成本、报价、利润、库存、指标 | 确定性工具，不让 LLM 心算 | 工作台自建计算器/查询工具 |

### 1.3 多模态理解（重要）

| 能力 | 用途 | 当前 OHUB |
|---|---|---|
| 图片理解 | 产品图/标签/证书/竞品截图/客户名片 | 多模态 chat 标签 57 个；具体以模型详情为准 |
| 视频理解 | 客户/市场/竞品短视频分析（后期） | 部分模型/协议；需按模型详情验证 |
| 文档理解 | PDF/表格/网页 | 多模态或文本抽取；平台未承诺统一文档解析能力 |
| 语音转文字/ASR | 会议/电话/客户语音/口述输入 | **不提供**；需 Whisper/本地或其他 provider |
| 语音翻译 | 多语种实时/离线 | **不提供**；先用文本翻译 + ASR/TTS 组合 |

### 1.4 生成（内容/媒体）能力（按阶段接入）

| 能力 | 用途 | 要求 | 当前 OHUB |
|---|---|---|---|
| 图像生成/编辑 | 商品图/海报/封面/报告插图/社媒素材 | 稳定文件输入（URL）、尺寸/比例/品牌风格、版权/肖像合规、成本控制 | image 28 个；支持 `/v1/media/generate` 异步、部分 OpenAI 图片端点（仅特定模型） |
| 视频生成 | 30 秒产品短片/演示/口播/故事板 | 时长/画幅/素材参考；异步轮询；失败退款处理 | video 96 个；媒体异步；成本/耗时高 |
| TTS 语音合成 | 多语种口播、客户跟进语音、培训 | 音色/语言/时长；商用授权；字幕 | audio 13 个；需 `/v1/skills/voices` 取音色；`/v1/media/generate` |
| 语音克隆 | 数字人/个人品牌口播 | 本人同意、活体/授权、撤回；数据合规 | OHUB 支持语音克隆（speech-2.8 等）；需同意与审核 |
| 数字人/形象 | 视频口播/营销素材 | 真人活体认证、授权、平台合规、肖像权 | `/v1/skills/avatars*`；需创建/认证/状态轮询/删除 |
| 音乐/音效 | 视频配乐/广告 | 版权/授权 | audio 类型含音乐生成模型；具体以模型表为准 |

> **媒体生成不是核心刚需**：Sprint 1–2 不依赖；Sprint 3+ 可作为内容/营销加速器。先保证文本/结构化/证据主链路。

### 1.5 平台/协议能力

- **OpenAI-compatible Chat / Responses**；
- **Anthropic Messages**；
- **Gemini generateContent / streamGenerateContent**；
- **异步媒体生成 + 轮询**；
- **流式输出**（chat）；
- **多模态输入**（图片/文档/视频按模型）；
- **工具/函数调用**（部分模型）；
- **结构化输出**（平台透传，不校验；客户端负责）；
- **联网搜索**（部分 chat 模型标签；需独立评估来源/引用）。

### 1.6 OHUB 当前缺口（必须显式承认）

- **无 embeddings**：不能直接实现 pgvector/RAG 向量化；需要另接（OpenAI/其他兼容 embedding、BGE/M3E 等本地/私有部署、或自建向量服务）。
- **无 ASR**：会议/语音转文字/电话录音需要外部或本地 Whisper 类模型。
- **无语音翻译**：可用 ASR + 文本翻译 + TTS 组合，或外部 provider。
- **无 OpenAI `/v1/audio/speech`**：TTS 走 `/v1/media/generate` 异步任务。
- **不是所有模型都支持每种协议/参数**：必须按 `/v1/skills/models/{name}` 返回 `api_endpoints`/参数为准，不能只按名称推断。
- **无 Idempotency-Key**：应用层自行保证幂等；重试前查 usage/task-status，避免重复付费。
- **渠道策略由 API Key 绑定**：应用不指定 channel_group；不能假设固定渠道。

---

## 2. 任务 → 模型层级（Model Router）

| 层级 | 任务示例 | 选型原则 | v0.1 优先级 |
|---|---|---|---|
| T0 轻量/快速 | 意图分类、实体抽取、标签、短摘要、路由、简单格式校验 | 成本低、延迟低、JSON 稳定；可多模型 fallback | 高（Onboarding/研究/内容抽取） |
| T1 通用对话/写作 | Onboarding、开发信草稿、内容、周报初稿 | 中文/英文表达好、指令遵循、成本可控 | 高 |
| T2 复杂推理 | Brain 规划、客户判断、谈判/案例推理、采购/利润/ROI、复盘 | 深思考/旗舰；多方案/代价/不确定性；高成本，按需调用 | 中高（Sprint 4） |
| T3 多模态/研究 | 官网/图片/文档/证书分析、竞品研究 | 多模态+长上下文+联网搜索；引用来源；防止 prompt injection | 中（Sprint 2） |
| T4 代码/生成式 UI | 临时 mini-app、报告/表格、自动化 | 代码能力；执行沙箱；人工审核 | 中（Sprint 4+） |
| T5 媒体生成 | 图片/视频/TTS/数字人 | 按模型详情选；异步轮询；成本/版权/授权 | 低（Sprint 3+） |
| T6 评估/裁判 | 质量/证据/风险/一致性评测 | 与生成模型不同源；结构化 rubric；可解释 | 中（Sprint 5，提前建基线） |
| E 向量/语音 | Embedding/Rerank/ASR | **OHUB 缺口**；另接本地/外部 provider | 高（Sprint 2 前解决） |

### 路由策略

1. 先按任务类型（`capability`/`intent`）和约束（输出 schema、语言、多模态、上下文长度、成本上限）定义候选模型；
2. 优先选择当前可用、满足能力、价格可接受、成功率高的模型；
3. 失败按错误类型 fallback：`channel_unavailable/upstream_error/server_error` 可换模型/key；`invalid_request/content_policy` 不盲目重试；
4. 关键任务（报价/谈判/审计）用高能力模型 + 人工复核；低风险批量任务用轻量模型；
5. 所有调用记录 `model_id`, `provider`, `endpoint`, `task_id/X-Task-Id`, tokens, cost, latency, finish_reason/error；形成成本/质量基线；
6. 模型变动/价格变动不得自动改变业务语义；需通过 Eval 回归。

---

## 3. 与 OHUB 对接的关键契约

### 3.1 认证与配置

- `Authorization: Bearer {API_KEY}`；也支持 `x-api-key` 等（优先级按平台）。
- API Key 从 `.env` 读取（当前项目 `.env` 尚未创建；skill 指示写入 `API_KEY`；`.env` 已在 `.gitignore`）。
- 绝不把 Key 写入前端/日志/仓库；服务端唯一持有；按 workspace 配置模型/预算。

### 3.2 协议适配

- **OpenAI 兼容**：`/v1/chat/completions`、`/v1/responses`；SDK base_url 必须带 `/v1`；`/v1/responses` 无状态，多轮/function_call 需完整重放，不依赖 `previous_response_id`。
- **Anthropic**：`/v1/messages`，必须 `max_tokens`，支持 stream/thinking。
- **Gemini**：`/v1beta/models/{model}:generateContent` / `:streamGenerateContent`；多模态放 `contents[].parts`；顶层不支持 attachments。
- **媒体**：`POST /v1/media/generate` 返回 `{code:200,data:{task_id}}`；`GET /v1/skills/task-status?task_id=...` 顶层 `state/is_final/result_urls`；轮询约 5 秒；不要按墙钟超时重复提交；不支持取消。
- **余额**：调用前 `GET /v1/skills/balance`；付费后 `GET /v1/skills/usage?detail=1`；聊天/媒体任务都可能出现在 usage。
- **计费**：按 token / 按次 / 按秒；价格实时查询 `/v1/skills/models/{name}/pricing`；单位算力；失败/空回复自动退款规则按平台。

### 3.3 稳定性与容错

- 长耗时任务（图片/视频/长思考）客户端读超时 ≥300 秒或改流式；检查响应体 `error`，不要只看 HTTP 状态；
- **不依赖幂等键**：客户端为每个业务动作生成 `run_id`；提交媒体前查 usage，记录 `task_id`，用 task-status 轮询；重试用同一本地 run 逻辑；避免重复计费；
- 不指定渠道；渠道策略由 Key 决定；
- 规则：`/v1/responses` 不能依赖 server-side state；`previous_response_id` 不可靠；必须完整重放；
- 结构化输出：客户端必须用 Zod/JSON Schema 校验；失败重试/降级到更稳定模型/人工；不要假设模型一定返回合法 JSON；
- 流式/长连接：处理 SSE 结束 `[DONE]`、错误帧、超时、断连后的任务找回。

### 3.4 成本/预算模型

- 在 `BrainRun`/`Artifact` 上记录调用与成本；每个 workspace 有每日/月预算与警告；
- 行前估算（token 上限/媒体时长）→ 预扣/审批（可选）→ 行后实际结算；
- 高成本模型调用（深思考/视频/长文档）需在 UI 提示预计成本/等待；
- 提供“成本优化档”：T0 常规、T1 质量、T2 深度；用户可选择。

### 3.5 安全/合规

- 私有客户资料/合同/邮件在发送外部模型前应获授权/脱敏；按 provider 数据策略与部署区域评估；
- 图片/视频/语音/数字人：素材授权、肖像权、版权、真人认证、撤回/删除；
- 不自动发布/发送模型生成内容；进入审批/人审；
- 提示注入：外部网页/邮件内容标记为不可信数据；工具调用最小权限；敏感动作人工确认；
- 评测偏见/幻觉：证据/未知/置信度、LLM-as-judge 不替代人审。

---

## 4. 工作台内的模型注册与数据模型

建议在 Core 增加（后续 Sprint 实现）：

```text
ModelProvider(id, name, base_url, auth_ref, status)
Model(id, provider_id, model_name, protocol, capabilities[], params_schema, context_window?, price_ref, status, source_updated_at)
ModelCapability(model_id, type: chat|vision|tool_calling|json|reasoning|coding|search|image|video|tts|asr|embedding, confidence)
ModelRoute(id, task_kind, required_capabilities[], preferred_models[], fallback_models[], max_cost, language, status)
ModelRun(id, workspace_id, brain_run_id, task_kind, model_id, endpoint, request_ref, response_ref, task_id, tokens, cost, latency_ms, finish_reason, error_code, created_at)
UsageLedger(id, workspace_id, model_run_id, unit, quantity, amount, currency, balance_after)
EmbeddingIndex(id, workspace_id, entity_type, entity_id, embedding_model, dim, vector_ref, version, created_at)
MediaJob(id, workspace_id, model_id, kind: image|video|audio, prompt_ref, params, task_id, state, result_urls, cost, refunded)
```

**原则**：模型元数据来自平台（/v1/skills/models），定时/按需同步；能力标签不等于保证，具体调用仍按模型详情/实际结果。

---

## 5. 分 Sprint 接入顺序

### Sprint 1（Onboarding / Company Brief / Brand Guide）

- 需要：T0/T1 chat 模型（结构化抽取 + 文案）；PDF/文本输入解析；JSON schema 校验/重试。
- 可选：多模态 chat（产品图/产品册图片理解）。
- 不依赖：图片/视频/TTS/数字人/embeddings。
- 验收：结构化输出稳定；中文/英文质量；错误可恢复；成本可记录。

### Sprint 2（Object Canvas / Evidence / web_research / ICP）

- 需要：T2/T3（推理+多模态+联网搜索/搜索工具）、长上下文；
- **必须先解决 embedding/rerank**（OHUB 不提供；接外部/本地 provider）；
- 文档/网页解析；引用来源、anti-prompt-injection；证据/未知。
- 可选：多模态图片理解（证书、产品图、竞品截图）。
- 验收：研究卡带来源/未知；RAG 检索质量；事实/假设分离。

### Sprint 3（Outreach / Approval / Email ingest / Content）

- 需要：T1 文案/多语言；T0 分类/实体抽取；结构化输出；敏感信息保护；
- 可选：图片生成（产品场景/社媒图）、TTS（后置）、视频/数字人（更后）；
- 媒体需：对象存储、异步任务、成本/审批。
- 验收：草稿质量/可审；不自动发；用户可改/拒。

### Sprint 4（Quote Advisor / Daily Brief / Weekly Review / Memory/Case）

- 需要：T2 深思考（复杂判断/谈判/复盘）；工具调用/计算器；案例检索（embedding+rerank）；T6 评估模型；
- 若接 WhatsApp/语音/会议：ASR（外部/本地）；TTS/数字人可选。
- 验收：多方案/代价/未知；证据引用；成本/延迟达标。

### Sprint 5（Eval / Pilot）

- 需要：T6 judge 模型、评估 harness、成本/安全/质量回归；
- 可用强模型对弱模型输出评估，但保留人工基线；
- 媒体/语音素材需合规审查。

### 更后：AI 内容工作室 / 营销素材 / 中东本地化

- image/video/audio/数字化人/语音克隆；
- 多语言 TTS/口播；视频场景；品牌一致性；
- 本地化不仅翻译，还包含视觉/审美/宗教文化/人物适配；
- 高成本能力需要用户手动启用/预算/审批。

---

## 6. 全方位接入的“能力总线”

建议在 Core 中统一四个 Gateway（不要让业务代码直接 fetch 模型）：

1. **LLM Gateway**：聊天/推理/结构化/流式/工具调用；OpenAI/Anthropic/Gemini adapter；模型路由/fallback/trace。
2. **Embedding Gateway**：外部 provider 或本地 embedding；向量存储/版本/租户隔离。
3. **Media Gateway**：OHUB 媒体异步任务（image/video/audio/TTS/avatars）；对象存储；轮询/通知/成本；授权/版权。
4. **Speech Gateway**：ASR（外部/本地）+ TTS/语音克隆；未来会议/电话/语音输入。
5. **Search/Connector Gateway**：web search/浏览器/邮件/CRM/文件/海关数据；工具化、带来源。

> 业务 Capability 只调用 Gateway；换 provider 不改业务；所有调用进 trace/cost/审批。

---

## 7. 验收清单（AI 接入）

- [ ] `.env`（或部署 secret）配置 `API_KEY`；未提交；服务端读取。
- [ ] 至少 1 个文本模型通过 LLM Gateway 完成结构化输出 + 重试 + 成本/延迟记录。
- [ ] 至少 1 个多模态/研究场景有来源/未知/引用。
- [ ] embedding provider 已确定并验证（OHUB 无）；RAG 检索有评估。
- [ ] 图片/视频/语音接入以异步任务方式运行；不重复扣费；失败/退款可观测。
- [ ] 模型列表/价格定时同步；路由能力标签与实际调用校验。
- [ ] 每 workspace 预算/余额/用量；高成本调用有提示/审批。
- [ ] 模型变更通过 eval 回归；人工审批边界保持。
- [ ] 语音/数字人/肖像/版权/隐私合规审查完成。

---

## 8. 一句话

> **全方位接入 = 文本/推理/长上下文/结构化/工具/搜索/文档多模态/图像/视频/语音/数字人/代码 UI/评估，全部经统一 Gateway 进入 Brain；模型可替换、上下文可追溯、成本可治理、外部动作需审批。OHUB 覆盖语言/媒体主体，但 embeddings 与 ASR 必须另接（外部或本地）。**
