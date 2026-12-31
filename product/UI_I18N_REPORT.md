# 界面中英文与多巴胺风格改造记录

日期：2026-12-31

## 这次改了什么

1. **全站中 / 英文切换**：右上角按钮切换「中文 / English」，写 cookie 后整页刷新；中文模式统一中文，英文模式统一英文。
2. **把术语换成日常说法**：面向第一次做外贸的年轻用户，不要求懂 AI 或本体论。
3. **按 StyleKit「多巴胺设计」重做视觉**：高饱和撞色、900 字重、圆角按钮和渐变卡片，同时保留原有页面与流程。
4. **保留并跑通功能**：今天页、客户与产品、待我确认、规则与经验、文件库、设置、开始设置占位页，以及“让小鲸写开发信 → 待确认 → 同意/不同意”的完整闭环。

## 一、通俗化用词对照

| 原来的说法 | 现在的说法 |
|---|---|
| 大脑 / Brain | 小鲸 |
| 对象画布 / 对象 | 客户与产品 / 资料条目 |
| 审批箱 / 审批 | 待我确认 / 确认 |
| 记忆与宪法 | 规则与经验 |
| 规则与经验里的 Constitution | 我们公司的做事规则 |
| 产物与案例库 | 文件库 |
| 上下文包 / ContextPack | 小鲸看过的资料 / 资料 |
| 产物 / Artifact | 文件 |
| 证据 / Evidence | 依据 |
| 主张 / 假设 / 未知 | 已知 / 猜测 / 还不知道 |
| 能力 / Capability | 能做的事 / 工具说明 |
| 运行 / BrainRun / Trace | 小鲸做的事 / 步骤 |
| 轨迹 | 步骤 |
| ICP | 理想客户 |
| MOQ | 最少订多少 |
| Brand Guide | 品牌说明书 |
| Sprint 0 / 第 0 阶段 | 演示版 |

界面里不再出现“本体、上下文包、产物、轨迹、能力、审批、对象画布、BrainRun、ContextPack、Artifact、L2”等说法。设置页也去掉了公司编号和开发文件路径，只留下普通用户需要知道的信息。

## 二、多语言实现

- **统一入口**：`apps/web/lib/i18n/config.ts` 注册语言、cookie 名 `jingmoto_locale`、默认中文。
- **集中文案**：`apps/web/lib/i18n/dictionaries.ts` 是中英文同结构字典；中英文键完全一致，类型由 `Messages` 约束。
- **服务端读取**：`apps/web/lib/i18n/server.ts` 通过 Next.js `cookies()` 读取语言，页面和 metadata 都按语言生成。
- **客户端切换**：`apps/web/components/language-switcher.tsx` 写 cookie 并刷新页面。
- **插值工具**：`apps/web/lib/i18n/template.ts` 处理 `{count}`、`{time}` 等占位符。
- **扩展方式**：新增语言只需在 `config.ts` 注册 locale、在字典里补一份同结构词典，并加入语言按钮；页面不需要改。
- **演示数据双语**：`packages/core/src/demo-i18n.ts` 只翻译合成的 `ws_demo` 演示内容，不翻译用户真实内容。
- **生成内容**：中文界面写出的开发信，买家看到的邮件正文仍为英文；英文界面的生成流程从参考信息到确认单、任务和步骤说明都保持英文。

## 三、视觉改造

- 颜色：热粉 `#ff006e`、电紫 `#8338ec`、阳光黄 `#ffbe0b`、活力蓝 `#3a86ff`、薄荷 `#06d6a0`、橘 `#fb5607`。
- 字体：Inter 700/900；Inter 文件已经放入 `apps/web/public/fonts`，运行时不再请求 Google Fonts，中文回退到系统字体。
- 圆角：卡片 24px、按钮和徽标 999px、输入框 16px。
- 卡片：白底柔影；业务卡片和“小鲸想说”使用电紫 → 活力蓝渐变。
- 按钮：全圆角主按钮、粉色投影、悬停上浮/放大、按下缩小，200ms 动效。
- 徽标：彩色胶囊 + emoji 装饰。
- 装饰：每屏最多 3 个半透明不规则色块；`prefers-reduced-motion` 下关闭位移动效。
- 文件库：Markdown 文件用安全的结构化渲染（标题、段落、列表、加粗、行内代码），不再直接显示 `#`、`**`。

## 四、验证结果

以下都是本次实际执行过的检查：

- `npm run typecheck`：通过（Web + Core）。
- `npm test`：**17 / 17 通过**。
  - 原有 13 项：seed、context、brain loop、approval、workspace 隔离、golden checks 等。
  - 新增 4 项：英文演示无中文残留；中文演示去掉主要 AI / 贸易缩写；英文生成全流程英文；中文生成文案通俗化且买家邮件保持英文。
- `NEXT_SKIP_TYPECHECK=1 npm run build`：通过，Next.js 16.5.3 生产构建成功。
- 页面路由：`/today`、`/canvas`、`/canvas/contact/ent_contact`、`/inbox`、`/memory`、`/library`、`/settings`、`/onboarding` 全部 200。
- 浏览器验收：Chrome 159 实际渲染，**28 个页面/视口组合**（中/英 × 桌面 1440px / 手机 390px）：
  - 全部无横向溢出（`bodyScrollWidth` 和 `htmlScrollWidth` 都不超过视口）；
  - 全部无禁用术语命中；
  - 桌面 H1 64px / 900；手机 H1 40.95px / 900；
  - 每屏 3 个装饰色块，按钮圆角 999px，卡片圆角 24px。
- 真实语言切换按钮：在 Chrome 里点击「English」后 `html lang` 变为 `en`、cookie 变为 `jingmoto_locale=en`；再点「中文」切回 `zh-CN` / `zh`。
- API 闭环：
  - 英文 `POST /api/brain/run` 生成英文草稿、确认单和跟进任务；`POST /api/approvals/{id}` 同意后页面显示 “You said yes”。
  - 中文 `POST /api/brain/run` 生成中文标题、说明和步骤；拒绝后页面显示“你已拒绝”。
  - 中文界面生成的买家邮件正文仍为英文，未混入中文产品名或案例内容。
  - 切换语言后，页面可见文本中没有 `Sprint`、`ContextPack`、`BrainRun`、`Artifact`、`L2` 等残留。

## 五、代表性截图

### 中文桌面：今天

![中文桌面今天页](ui-acceptance/zh-desktop-today.png)

### 英文桌面：今天

![英文桌面今天页](ui-acceptance/en-desktop-today.png)

### 中文手机：客户与产品

![中文手机客户与产品页](ui-acceptance/zh-mobile-canvas.png)

### 英文手机：设置

![英文手机设置页](ui-acceptance/en-mobile-settings.png)

## 六、已知限制

1. 已生成的确认单、任务和文件会保留“生成时所用语言”，不会因为事后切换界面语言而自动改写；页面框架、按钮、说明和标题始终跟随当前语言。
2. 演示数据只覆盖内置的合成演示公司 `ws_demo`；以后用户自己上传的公司资料、客户邮件和文件保持原文，不做机器翻译。
3. 演示版仍不调用真实大模型、不真正发送邮件、不付款；“同意”只记录决定。
4. 规则与经验的编辑、开始设置的正式流程仍属于后续版本，目前页面保留了入口和说明。
