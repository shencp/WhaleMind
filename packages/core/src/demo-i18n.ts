/**
 * Presentation-layer translations for the synthetic demo seed only.
 *
 * User-entered data, uploaded evidence, and real customer content must never be
 * machine-translated here. English-mode Brain runs read this localized demo
 * source so generated drafts and approvals stay in one language.
 */
const EN_BRAND_GUIDE = `# Brand guide v0.1 (demo)

## Who we are
Haiqiao Industrial Supply helps small businesses in Australia and New Zealand buy disposable protective supplies from China.

## What we deliver
- Papers you can check: CE / ISO 13485 certificates (we check that they are still valid for each batch)
- Steady supply: a partner factory plus a backup plan
- Careful checks: specs, packaging, how much fits in a container, and delivery time

## How we sound
Professional, calm, and specific. Show the facts first, then talk about price. Do not exaggerate or promise what we cannot do.

## What we do not say
- We do not pretend to be the factory unless that is true
- We do not make up customer cases, certificates, or test results
- We do not promise a delivery date, price, or payment before it is confirmed
`;

const EN_IDEAL_CUSTOMER = `# Ideal customer sheet (demo)

**Who we are looking for**: small and mid-sized sellers of food-service and medical supplies in Australia and New Zealand, serving food processing, food service, or aged care.

**A good fit if**: they already import or plan to; they sell to food processing, food service, or aged care; they can order enough to meet our smallest order.

**Not a fit if**: they only buy small amounts locally; they only sell from local stock one item at a time; they do not need proper certificates.

**Why they might buy**: they want steady supply, proper certificates, and a second supplier to fall back on.

**Guesses still to check**:
- Are the current supplier's late deliveries real and still happening?
- Do they care more about on-time delivery and certificates than the lowest price?
- Can Alex make the final call, and will Alex speak up for us inside the company?
`;

const ZH_BRAND_GUIDE = `# 品牌说明书 v0.1（演示）

## 我们是谁
海桥工业用品，帮澳大利亚和新西兰的小公司从中国买一次性防护用品。

## 我们能做什么
- 证书都可以查：CE / ISO 13485（每一批都确认证书是否还有效）
- 稳定供货：有合作工厂，也有备选方案
- 认真核对：规格、包装、一个柜能装多少、什么时候能交货

## 我们说话的方式
专业、平和、说具体的事。先讲事实，再谈价格。不夸大，也不答应做不到的事。

## 哪些话不说
- 除非真的是工厂，否则不说自己是工厂
- 不编造客户案例、证书或检测结果
- 没确认前，不答应交货时间、价格或赔钱
`;

const ZH_IDEAL_CUSTOMER = `# 理想客户一页纸（演示）

**我们想找的客户**：澳大利亚和新西兰卖餐饮服务用品和医疗耗材的经销商（中小企业，服务食品加工、餐饮或养老护理）。

**什么情况合适**：已经进口过，或正打算进口；客户是食品加工、餐饮或养老护理；一次能订到我们的最少订量。

**什么情况不合适**：只在本地小量补货；只卖本地仓库现货、一件也代发；不需要正规证书。

**他们为什么买**：想稳定补货、要有正规证书、想多找一家备用供应商。

**还需要确认的猜测**：
- 现在的供应商是不是真的经常晚交货，而且一直没改好
- 他们是不是更看重按时交货和正规证书，而不是最低价
- Alex 能不能拍板，愿不愿意帮我们说话
`;

const ZH_TO_EN: Record<string, string> = {
  "海桥工业用品（演示容器）": "Haiqiao Supply (Demo)",
  "帮助澳新中小批发商稳定采购合规、可追溯的一次性防护耗材。":
    "Help small and mid-sized wholesalers in Australia and New Zealand buy disposable protective supplies that meet the rules and can be traced.",
  "先验证再承诺": "Validate before committing",
  "客户第一需求": "Customer's primary need first",
  "诚实透明": "Honest and transparent",
  "长期复利": "Long-term compounding",
  "专业、克制、具体；先给证据，再讲价格。":
    "Professional, restrained, specific; lead with evidence, then discuss price.",
  "澳大利亚": "Australia",
  "新西兰": "New Zealand",
  "报价注明有效期与假设": "Quotes state validity and assumptions",
  "交期报价留缓冲": "Build buffer into quoted lead times",
  "不承诺做不到的交期": "Never promise lead times we cannot meet",
  "不伪造认证、客户案例或来源": "Never fabricate certifications, customer cases, or sources",
  "不自动对外承诺价格或交期": "Never make automatic price or lead-time commitments",
  "每周有效触达 ≥ 5": "Reach at least 5 companies each week",
  "两周内验证 ≥ 1 个 ICP 假设": "Check at least one guess about our ideal customer within two weeks",
  "30 天内获得 ≥ 1 个有效回复或报价机会":
    "Get at least one real reply or price request within 30 days",
  "完成 20 家澳新目标公司首轮触达": "Contact the first 20 target companies in Australia and New Zealand",
  "有效触达数": "Number of companies reached",
  "拿到首个食品服务耗材询盘/样品机会":
    "Get the first price question or sample request for food-service supplies",
  "有效回复或样品机会": "Useful replies or sample requests",
  "验证产品/供应链/ICP 的初始假设": "Check our first guesses about the product, suppliers, and ideal customer",
  "Southern Cross Safety Supplies — 官网摘要（演示）":
    "Southern Cross Safety Supplies — website summary (demo)",
  "行业展现场记录（演示）": "Trade fair field notes (demo)",
  "首轮询盘邮件（演示）": "First inquiry email (demo)",
  "认证文件清单（演示）": "Certification document list (demo)",
  "食品级一次性丁腈手套": "Food-grade disposable nitrile gloves",
  "面向食品加工与餐饮渠道的 powder-free 丁腈手套；演示产品资料，价格与认证仅作 demo。":
    "Powder-free nitrile gloves for food processing and food service; demo product data only, pricing and certifications are illustrative.",
  "华东匿名合作工厂（演示）": "East China anonymized partner factory (demo)",
  "具备丁腈手套 OEM 能力的演示合作工厂；需核验证书有效期与旺季产能。":
    "A demo partner factory that can make nitrile gloves for us; we still need to check its certificates and busy-season capacity.",
  "华东匿名合作工厂": "East China anonymized partner factory",
  "工厂业务部（演示）": "Factory sales team (demo)",
  "澳新食品服务与医疗耗材分销商": "Food-service and medical-supply sellers in Australia and New Zealand",
  "具有进口经验、服务食品加工/餐饮/养老护理客户、单次采购可达到 MOQ 的中小型分销商。":
    "Small and mid-sized sellers who already import, serve food processing, food service, or aged-care customers, and can order enough to meet our smallest order.",
  "有进口经验或明确进口计划": "Import experience or a clear import plan",
  "下游为食品加工、餐饮或养老护理": "Downstream customers in food processing, food service, or aged care",
  "单次采购可达到 MOQ": "Can order enough to meet our smallest order",
  "仅做本地零散补货": "Only small local replenishment",
  "只接受本地库存一件代发": "Only accept local-stock dropshipping",
  "没有合规文件要求": "No compliance document requirements",
  "经销流通": "Distribution and wholesale",
  "稳定补货、合规文件、备用供应商": "Reliable replenishment, compliance documents, backup supplier",
  "采购经理": "Procurement Manager",
  "质量/合规负责人": "Quality / Compliance Lead",
  "业务负责人": "Business Lead",
  "需求验证 / 备选供应商评估": "Needs validation / backup supplier evaluation",
  "官网/展会/搜索": "Website / trade fair / search",
  "索要规格与认证": "Request specifications and certifications",
  "样品/小批量测试": "Sample / small-batch testing",
  "试单": "Trial order",
  "常规采购": "Regular purchasing",
  "他们更关心稳定交期与合规文件，而不是绝对最低价":
    "They care more about reliable delivery dates and proper certificates than the very lowest price",
  "现有供应商的交付问题可能创造二供窗口":
    "The incumbent supplier's delivery issues may create a second-supplier opening",
  "澳大利亚中小型安全与卫生耗材分销商，服务食品服务与养老护理客户（演示数据）。":
    "A small Australian seller of safety and hygiene supplies, serving food-service and aged-care customers (demo data).",
  "采购经理（演示联系人）；关注 MOQ、交期与 CE 文件；是否最终决策人待确认。":
    "Procurement manager (demo contact). Cares about the smallest order, delivery time, and CE certificates. We still do not know if he can make the final call.",
  "澳新渠道首轮询价：丁腈手套": "First ANZ channel inquiry: nitrile gloves",
  "客户正在评估第二供应商；已询问 MOQ、交期与 CE 文件（演示）。":
    "The customer is looking at a second supplier. They asked about the smallest order, delivery time, and CE certificates (demo).",
  "演示报价：600 箱丁腈手套": "Demo quote: 600 cartons of nitrile gloves",
  "FOB Ningbo 演示报价；付款方式与交期需审批后才能对外。":
    "Demo quote with handover at Ningbo port. Payment and delivery terms must be checked by you before they go out.",
  "服务客户": "Serves customers",
  "食品服务与养老护理客户（演示）": "Food-service and aged-care customers (demo)",
  "采购动机": "Why they might buy",
  "正在评估第二供应商（演示推断）": "Evaluating a second supplier (demo inference)",
  "当前供应商与合同到期时间": "Current supplier and contract expiry",
  "决策权限": "Decision authority",
  "Alex 是否为最终决策人待确认（演示）": "Whether Alex has final decision authority is unconfirmed (demo)",
  "职位": "Role",
  "Procurement Manager（演示）": "Procurement Manager (demo)",
  "证书有效期": "Are the certificates still valid?",
  "CE / ISO 13485 证书有效期需向工厂核验（演示）":
    "We still need to ask the factory whether the CE and ISO 13485 certificates are valid (demo).",
  "Alex 发来首轮询价，询问 MOQ、交期与 CE 文件（演示事件）。":
    "Alex sent a first inquiry and asked about the smallest order, delivery time, and CE certificates (demo event).",
  "完成客户官网/展会记录的初步背调；仍需核验供应商与决策权限（演示）。":
    "Looked at the customer's website and notes from the trade fair. Still need to check the supplier and who can make the final call (demo).",
  "客户希望收到 600 箱 FOB 报价与交期（演示）。":
    "The customer asked for a Ningbo-port price and delivery time for 600 cartons (demo).",
  "确认 CE / ISO 13485 证书有效期与 MOQ":
    "Ask the factory about certificate validity and the smallest order",
  "向工厂核验证书有效期、证书范围与旺季产能；结果写入 Product/Supplier 卡并更新证据。":
    "Ask the factory whether the certificates are valid, what they cover, and how much they can make in busy season. Write the answer in the product and supplier info and add the source.",
  "补全 20 家澳新目标公司清单": "Build the list of 20 ANZ target companies",
  "优先找服务食品服务/养老护理、有进口经验的澳新分销商；记录来源与待验证假设。":
    "Look first for sellers in Australia and New Zealand that serve food service or aged care and already import. Write down where the info came from and what is still a guess.",
  "Brand Guide v0.1（演示）": "Brand guide v0.1 (demo)",
  "ICP 一页纸（演示）": "Ideal customer sheet (demo)",
  "不伪造认证、客户案例或来源；无证据的内容必须标注为假设/未知。":
    "Never fabricate certifications, customer cases, or sources; content without evidence must be labeled as assumption / unknown.",
  "所有对外发送、报价、交期/付款承诺必须经人审批；AI 只准备草稿。":
    "Every outbound send, quote, or lead-time / payment commitment requires human approval; AI only prepares drafts.",
  "报价必须同时标注有效期、汇率/运费假设与待确认项。":
    "Quotes must state validity, FX / freight assumptions, and open items.",
  "Alex 的交付痛点（演示）": "Alex's delivery pain points (demo)",
  "Alex 在展会提到现有丁腈手套供应商上季度两次延迟交付；CE 文件对他们的养老护理客户很重要。":
    "Alex mentioned at the trade fair that the current nitrile glove supplier missed two deliveries last quarter; CE documentation matters for their aged-care customers.",
  "演示产品关键卖点": "Demo product key selling points",
  "food-grade nitrile gloves：powder-free、textured fingertips、CE / ISO 13485（需核验有效期）、MOQ 300 cartons、lead time 25 days。":
    "Food-grade nitrile gloves: powder-free, textured fingertips, CE / ISO 13485 (validity to be checked), smallest order 300 cartons, made in 25 days.",
  "演示案例：不要把关系当作价格竞争力":
    "Demo case: do not treat relationships as price competitiveness",
  "一个合作多年的老客户表示竞品报价低 13%，供应商只解释关系、仅小幅降价，未核实客户真实需求，最终把老品订单转给竞品。":
    "A long-standing customer said a competitor was 13% cheaper; the supplier only cited the relationship and made a small price cut without verifying the customer's real needs, and the incumbent order ultimately went to the competitor.",
  "老客户采购": "The old customer's buying team",
  "业务员": "Salesperson",
  "竞品供应商": "Competitor supplier",
  "只讲关系、不跟进新需求": "Rely on the relationship and ignore new needs",
  "依赖旧关系，认为客户不会换供应商。":
    "Depend on the old relationship and assume the customer will not switch suppliers.",
  "误判客户真实动机": "Misread the customer's real motivation",
  "错失价格/方案窗口": "Miss the pricing / solution window",
  "客户转单": "Customer switches the order",
  "被当作可替代供应商": "Perceived as a replaceable supplier",
  "核实竞品报价与客户真实痛点，重做方案":
    "Verify the competitor quote and the customer's real pain points, then rebuild the proposal",
  "验证报价是否真实；对齐客户需求；在利润内给可执行方案。":
    "Verify whether the quote is real; align with customer needs; offer an executable proposal within margin.",
  "需要更多沟通与时间": "Requires more communication and time",
  "仍可能失去订单，但更早止损/学习":
    "May still lose the order, but stops the loss / learns earlier",
  "产品同质化、无独家价值": "Commoditized product with no unique value",
  "客户长期关系": "Long-standing customer relationship",
  "失去大订单": "Lost a major order",
  "关系仍在但信任受损": "Relationship remains, but trust is damaged",
  "老品订单转给竞品，后因市场/库存/运费变化未能挽回。":
    "The incumbent order went to the competitor and was not recovered after market, inventory, and freight changes.",
  "关系是加分，不是价格的替代品；客户第一需求与真实竞品信息必须验证；成功不可复制，失败模式更可复用。":
    "Relationships are a bonus, not a substitute for price; the customer's primary need and real competitor information must be verified; successes are hard to replicate, but failure patterns are more reusable.",
  "价格异议": "Price objection",
  "失败案例": "Failure case",
  "演示": "demo",
  "Brand Guide v0.1（演示）\n\n## 我们是谁\n海桥工业用品，专注澳新市场的一次性防护耗材供应与整合。\n\n## 我们的价值\n- 合规文件可追溯：CE / ISO 13485（有效期需随批核验）\n- 稳定补货：合作工厂 + 备选方案\n- 专业核对：规格、包装、单柜装载与交期\n\n## 语气\n专业、克制、具体；先给证据，再讲价格；不夸大、不承诺做不到的事。\n\n## 不说什么\n- 不称自己是工厂，除非证据与身份一致\n- 不伪造客户案例/证书/检测结果\n- 不承诺未经确认的交期、价格或赔付\n":
    "# Brand guide v0.1 (demo)\n\n## Who we are\nHaiqiao Industrial Supply helps small businesses in Australia and New Zealand buy disposable protective supplies from China.\n\n## What we deliver\n- Papers you can check: CE / ISO 13485 certificates (we check that they are still valid for each batch)\n- Steady supply: a partner factory plus a backup plan\n- Careful checks: specs, packaging, how much fits in a container, and delivery time\n\n## How we sound\nProfessional, calm, and specific. Show the facts first, then talk about price. Do not exaggerate or promise what we cannot do.\n\n## What we do not say\n- We do not pretend to be the factory unless that is true\n- We do not make up customer cases, certificates, or test results\n- We do not promise a delivery date, price, or payment before it is confirmed\n",
  "ICP 一页纸（演示）\n\n**目标客户**：澳新食品服务与医疗耗材分销商（SME，服务食品加工/餐饮/养老护理）。\n\n**正向条件**：有进口经验或明确进口计划；下游为食品/餐饮/养老；采购量可达到 MOQ。\n\n**反向排除**：仅本地零散补货；只接受本地库存一件代发；无合规要求。\n\n**采购动机**：稳定补货、合规文件、备用供应商。\n\n**待验证假设**：\n- 当前供应商交付问题是否真实且持续\n- 他们更在意稳定交期/合规，而不是最低价\n- Alex 的决策权限与内部推动力\n":
    "# Ideal customer sheet (demo)\n\n**Who we are looking for**: small and mid-sized sellers of food-service and medical supplies in Australia and New Zealand, serving food processing, food service, or aged care.\n\n**A good fit if**: they already import or plan to; they sell to food processing, food service, or aged care; they can order enough to meet our smallest order.\n\n**Not a fit if**: they only buy small amounts locally; they only sell from local stock one item at a time; they do not need proper certificates.\n\n**Why they might buy**: they want steady supply, proper certificates, and a second supplier to fall back on.\n\n**Guesses still to check**:\n- Are the current supplier's late deliveries real and still happening?\n- Do they care more about on-time delivery and certificates than the lowest price?\n- Can Alex make the final call, and will Alex speak up for us inside the company?\n"
};

function artifactContent(value: string, locale: "zh" | "en"): string | null {
  if (value.startsWith("# Brand Guide v0.1（演示）") && value.includes("## 我们是谁")) {
    return locale === "en" ? EN_BRAND_GUIDE : ZH_BRAND_GUIDE;
  }
  if (value.startsWith("# ICP 一页纸（演示）") && value.includes("**目标客户**")) {
    return locale === "en" ? EN_IDEAL_CUSTOMER : ZH_IDEAL_CUSTOMER;
  }
  return null;
}

/** Keep generated demo names readable when a Chinese-mode run embeds them. */
function polishChineseText(value: string): string {
  return value
    .replaceAll("Alex Morgan (Demo)", "Alex Morgan（演示）")
    .replaceAll("Southern Cross Safety Supplies (Demo)", "Southern Cross Safety Supplies（演示）")
    .replaceAll("Haiqiao Industrial Supply (Demo Container)", "海桥工业用品（演示容器）")
    .replaceAll("） 的", "）的")
    .replaceAll("） 有没有", "）有没有")
    .replaceAll("） 写好", "）写好");
}

function translateStrings(value: unknown, map: Record<string, string>, locale: "zh" | "en"): unknown {
  if (typeof value === "string") {
    const artifact = artifactContent(value, locale);
    if (artifact) return artifact;
    if (map[value] !== undefined) return map[value];
    return locale === "zh" ? polishChineseText(value) : value;
  }
  if (Array.isArray(value)) return value.map((item) => translateStrings(item, map, locale));
  if (value && typeof value === "object") {
    const result: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      result[key] = translateStrings(item, map, locale);
    }
    return result;
  }
  return value;
}

/** Everyday English for the few acronym-heavy values in the demo seed. */
const EN_POLISH: Record<string, string> = {
  "Demo evidence (synthetic): Southern Cross Safety Supplies distributes safety and hygiene consumables to food-service and aged-care customers across Australia.":
    "Demo source (made up): Southern Cross Safety Supplies sells safety and hygiene supplies to food-service and aged-care customers across Australia.",
  "Demo note (synthetic): At the ANZ trade fair, Alex mentioned that the current nitrile glove supplier missed two deliveries last quarter and that CE documentation is important for their aged-care customers.":
    "Demo note (made up): At the Australia and New Zealand trade fair, Alex said the current nitrile glove supplier missed two deliveries last quarter. CE certificates matter to their aged-care customers.",
  "Demo email (synthetic): We are evaluating a second supplier for food-grade nitrile gloves. Please share MOQ, lead time and CE documentation. — Alex Morgan":
    "Demo email (made up): We are looking at a second supplier for food-grade nitrile gloves. Please tell us the smallest order, how long delivery takes, and whether you have CE certificates. — Alex Morgan",
  "Demo certificate list: CE, ISO 13485. Expiry dates still need to be confirmed with the factory.":
    "Demo certificate list: CE, ISO 13485. We still need to ask the factory whether they are still valid.",
  "USD 4.20–5.80 / box (FOB Ningbo, demo only)":
    "USD 4.20–5.80 per box, handed over at Ningbo port (demo only)",
  "Nitrile glove OEM; 4 production lines": "Makes nitrile gloves for other brands; 4 production lines",
  "Sample order completed; second source not yet validated":
    "One sample order done; the second factory has not been checked yet",
  "Peak-season capacity": "How much they can make in busy season",
  "Certificate expiry needs confirmation": "We still need to confirm the certificates are valid",
  "SME, 20–50 employees": "Small company, 20–50 employees",
  "Distributor": "Seller",
  "Food service distributors": "Sellers of food-service supplies",
  "Own label + third-party brands": "Own brand + other brands",
  "Existing importer (demo assumption; to verify)": "Already imports (demo guess; to confirm)",
  "Alex mentioned delivery misses and CE documentation requirements (demo).":
    "Alex mentioned late deliveries and CE certificates (demo).",
  "Lead time": "Delivery time",
  "CE documentation": "CE certificates",
  "MOQ": "Smallest order",
  "Demo persona; replace with consent-based real contact before outreach.":
    "Demo contact. Replace with a real person who agreed to be contacted before you reach out.",
  "inbound email (demo)": "Email from the customer (demo)",
  "FOB Ningbo": "Handover at Ningbo port",
  "Second-supplier window; CE documentation is a key concern.":
    "They may be looking for a second supplier. CE certificates are a big concern.",
  "USD 5.10 / box": "USD 5.10 per box",
  "approx. 14.7% before other costs (demo)": "About 14.7% before other costs (demo)",
  "30% T/T deposit, 70% before shipment": "Pay 30% first, then the rest before shipping",
  "25–30 days after deposit and artwork confirmation":
    "25–30 days after the deposit and artwork are confirmed",
  "Raw material stable": "Raw material price stays the same",
  "Ocean freight and destination charges excluded":
    "Sea freight and charges after arrival are not included",
  "Procurement Manager（演示）": "Procurement manager (demo)"
};

/** English demo values shown in Chinese mode. Codes, URLs, emails and IDs stay intact. */
const EN_TO_ZH: Record<string, string> = {
  "Demo evidence (synthetic): Southern Cross Safety Supplies distributes safety and hygiene consumables to food-service and aged-care customers across Australia.":
    "演示证据（合成）：Southern Cross Safety Supplies 向澳大利亚餐饮服务与养老护理客户分销安全与卫生耗材。",
  "Demo note (synthetic): At the ANZ trade fair, Alex mentioned that the current nitrile glove supplier missed two deliveries last quarter and that CE documentation is important for their aged-care customers.":
    "演示记录（合成）：在澳大利亚和新西兰的展会上，Alex 说现在的丁腈手套供应商上个季度两次晚交货，而且他们的养老护理客户很在意 CE 证书。",
  "Demo email (synthetic): We are evaluating a second supplier for food-grade nitrile gloves. Please share MOQ, lead time and CE documentation. — Alex Morgan":
    "演示邮件（合成）：我们正在考虑找第二家食品级丁腈手套供应商。请告诉我们最少订多少、多久能交货，以及有没有 CE 证书。—— Alex Morgan",
  "Demo certificate list: CE, ISO 13485. Expiry dates still need to be confirmed with the factory.":
    "演示证书清单：CE、ISO 13485。证书还有效吗，还要问工厂。",
  "PPE / Disposable Gloves": "个人防护用品 / 一次性手套",
  "Nitrile Butadiene Rubber (NBR)": "丁腈橡胶（NBR）",
  "Powder-free": "无粉",
  "Textured fingertips": "指尖有防滑纹",
  "100 pcs/box": "100 只 / 盒",
  "10 boxes/carton": "10 盒 / 箱",
  "Food processing": "食品加工",
  "Food service": "餐饮服务",
  "Aged care hygiene": "养老护理",
  "100 pcs/box; 10 boxes/carton": "100 只 / 盒；10 盒 / 箱",
  "300 cartons": "300 箱",
  "25 days": "25 天",
  "USD 4.20–5.80 / box (FOB Ningbo, demo only)": "每盒 4.20–5.80 美元（宁波港交货，仅演示）",
  "USD 3.90 / box": "USD 3.90 / 盒",
  "USD 0.15 / box": "USD 0.15 / 盒",
  "USD 0.08 / box": "USD 0.08 / 盒",
  "Nitrile glove OEM; 4 production lines": "能帮我们代工丁腈手套；有 4 条生产线",
  "Sample order completed; second source not yet validated": "做过一次样品单；还没验证第二家工厂",
  "Peak-season capacity": "旺季能做多少",
  "Certificate expiry needs confirmation": "证书还有效吗，需要确认",
  "Southern Cross Safety Supplies (Demo)": "Southern Cross Safety Supplies（演示）",
  "Australia": "澳大利亚",
  "SME, 20–50 employees": "中小企业，20–50 名员工",
  "Distributor": "经销商",
  "Food service distributors": "卖餐饮服务用品的经销商",
  "Aged-care facilities": "养老护理机构",
  "Own label + third-party brands": "自有品牌 + 第三方品牌",
  "Existing importer (demo assumption; to verify)": "已经在进口（演示猜测，还要确认）",
  "Alex mentioned delivery misses and CE documentation requirements (demo).": "Alex 提到经常晚交货，还特别在意 CE 证书（演示）。",
  "Alex Morgan (Demo)": "Alex Morgan（演示）",
  "Procurement Manager": "采购经理",
  "unverified": "还没确认",
  "influencer": "能说上话，但不能最后拍板",
  "Lead time": "交货时间",
  "CE documentation": "CE 证书",
  "MOQ": "最少订多少",
  "Demo persona; replace with consent-based real contact before outreach.": "演示联系人。正式联系前，要换成你确实有联系方式的真人。",
  "inbound email (demo)": "客户发来的邮件（演示）",
  "600 cartons": "600 箱",
  "FOB Ningbo": "宁波港交货",
  "USD 4.80 / box (demo)": "每盒 4.80 美元（演示）",
  "Second-supplier window; CE documentation is a key concern.": "他们可能想找第二家供应商；CE 证书是重点。",
  "USD 5.10 / box": "每盒 5.10 美元",
  "approx. 14.7% before other costs (demo)": "约 14.7% 的利润（还没扣其他费用，演示）",
  "30% T/T deposit, 70% before shipment": "先付 30%，发货前付清 70%",
  "25–30 days after deposit and artwork confirmation": "确认定金和包装稿后，25–30 天做好",
  "15 days": "15 天",
  "Raw material stable": "原材料价格不变",
  "Ocean freight and destination charges excluded": "不含海运费和到港后的费用",
  "Procurement Manager（演示）": "采购经理（演示）"
};

/** Demo copy polished into everyday Chinese for the Chinese presentation. */
const ZH_POLISH: Record<string, string> = {
  "帮助澳新中小批发商稳定采购合规、可追溯的一次性防护耗材。":
    "帮助澳大利亚和新西兰的中小批发商稳定买到合规、能查来源的一次性防护用品。",
  "每周有效触达 ≥ 5": "每周至少联系 5 家公司",
  "30 天内获得 ≥ 1 个有效回复或报价机会":
    "30 天内收到至少 1 个有用回复或问价",
  "报价注明有效期与假设": "报价里写清楚有效期和前提",
  "交期报价留缓冲": "报交货时间时留一点余量",
  "不承诺做不到的交期": "做不到的交货时间，不答应",
  "不自动对外承诺价格或交期": "不会自己答应价格或交货时间",
  "不伪造认证、客户案例或来源": "不编造证书、客户案例或来源",
  "专业、克制、具体；先给证据，再讲价格。": "专业、平和、说具体的事；先给依据，再谈价格。",
  "有效触达数": "联系到的公司数",
  "拿到首个食品服务耗材询盘/样品机会": "拿到第一个餐饮服务用品的问价或样品请求",
  "有效回复或样品机会": "有用的回复或样品请求",
  "首轮询盘邮件（演示）": "第一封来问价的邮件（演示）",
  "行业展现场记录（演示）": "展会上记下的事（演示）",
  "面向食品加工与餐饮渠道的 powder-free 丁腈手套；演示产品资料，价格与认证仅作 demo。":
    "面向食品加工和餐饮店的无粉丁腈手套；这是演示产品资料，价格和证书只作演示。",
  "FOB Ningbo 演示报价；付款方式与交期需审批后才能对外。":
    "宁波港交货的演示报价；怎么付款、多久交货，要你同意后才能发给客户。",
  "确认 CE / ISO 13485 证书有效期与 MOQ":
    "向工厂确认证书是否有效，以及最少订多少",
  "向工厂核验证书有效期、证书范围与旺季产能；结果写入 Product/Supplier 卡并更新证据。":
    "向工厂问清楚证书是否有效、能用在哪些产品上，以及旺季能做多少；把答案写进产品和供应商资料，并补上依据。",
  "补全 20 家澳新目标公司清单":
    "列出 20 家想联系的澳大利亚和新西兰公司",
  "优先找服务食品服务/养老护理、有进口经验的澳新分销商；记录来源与待验证假设。":
    "先找澳大利亚和新西兰那些服务餐饮或养老护理、已经进口过的经销商。每找到一家，都记下你是在哪里看到的，以及哪些还只是猜测。",
  "完成 20 家澳新目标公司首轮触达":
    "先联系 20 家澳大利亚和新西兰的目标公司",
  "两周内验证 ≥ 1 个 ICP 假设":
    "两周内确认至少 1 个关于理想客户的猜测",
  "验证产品/供应链/ICP 的初始假设":
    "先验证我们对产品、供应商和理想客户的猜测",
  "澳新食品服务与医疗耗材分销商":
    "澳大利亚和新西兰卖餐饮服务用品和医疗耗材的经销商",
  "具有进口经验、服务食品加工/餐饮/养老护理客户、单次采购可达到 MOQ 的中小型分销商。":
    "已经进口过、服务食品加工或餐饮或养老护理客户、一次能订到最少订量的中小型经销商。",
  "单次采购可达到 MOQ": "一次能订到我们的最少订量",
  "他们更关心稳定交期与合规文件，而不是绝对最低价":
    "他们更在意能不能按时交货和证书是否齐全，而不是价格最低",
  "具备丁腈手套 OEM 能力的演示合作工厂；需核验证书有效期与旺季产能。":
    "能帮我们代工丁腈手套的演示工厂；证书是否有效、旺季能做多少，都还要问清楚。",
  "采购经理（演示联系人）；关注 MOQ、交期与 CE 文件；是否最终决策人待确认。":
    "采购经理（演示联系人）。他在意最少订多少、多久能交货、有没有 CE 证书。他能不能最后拍板，还不知道。",
  "客户正在评估第二供应商；已询问 MOQ、交期与 CE 文件（演示）。":
    "客户在考虑换第二家供应商，问了最少订多少、多久交货和 CE 证书（演示）。",
  "Alex 发来首轮询价，询问 MOQ、交期与 CE 文件（演示事件）。":
    "Alex 发来第一封问价的邮件，问了最少订多少、多久能交货和 CE 证书（演示事件）。",
  "客户希望收到 600 箱 FOB 报价与交期（演示）。":
    "客户想要 600 箱的宁波港交货价和交货时间（演示）。",
  "完成客户官网/展会记录的初步背调；仍需核验供应商与决策权限（演示）。":
    "看过了客户网站和展会记录；供应商和谁能拍板，还要再确认（演示）。",
  "CE / ISO 13485 证书有效期需向工厂核验（演示）":
    "CE 和 ISO 13485 证书是否还有效，要问工厂（演示）。",
  "当前供应商与合同到期时间": "现在的供应商是谁，合同什么时候到期",
  "决策权限": "能不能拍板",
  "采购动机": "为什么想买",
  "服务客户": "服务哪些客户",
  "证书有效期": "证书还有效吗",
  "正在评估第二供应商（演示推断）": "可能正在找第二家供应商（演示猜测）",
  "食品服务与养老护理客户（演示）": "餐饮服务和养老护理客户（演示）",
  "演示案例：不要把关系当作价格竞争力": "演示案例：熟关系不能代替好价格",
  "澳新渠道首轮询价：丁腈手套": "澳大利亚和新西兰客户第一次来问价：丁腈手套",
  "food-grade nitrile gloves：powder-free、textured fingertips、CE / ISO 13485（需核验有效期）、MOQ 300 cartons、lead time 25 days。":
    "食品级丁腈手套：无粉、指尖有防滑纹、CE / ISO 13485 证书（还要确认是否有效）、最少订 300 箱、25 天能做好。",
  "演示产品关键卖点": "演示产品的几个优点",
  "Brand Guide v0.1（演示）": "品牌说明书 v0.1（演示）",
  "# Brand Guide v0.1（演示）\n\n": "# 品牌说明书 v0.1（演示）\n\n",
  "Brand Guide v0.1（演示）\n\n## 我们是谁\n海桥工业用品，专注澳新市场的一次性防护耗材供应与整合。\n\n## 我们的价值\n- 合规文件可追溯：CE / ISO 13485（有效期需随批核验）\n- 稳定补货：合作工厂 + 备选方案\n- 专业核对：规格、包装、单柜装载与交期\n\n## 语气\n专业、克制、具体；先给证据，再讲价格；不夸大、不承诺做不到的事。\n\n## 不说什么\n- 不称自己是工厂，除非证据与身份一致\n- 不伪造客户案例/证书/检测结果\n- 不承诺未经确认的交期、价格或赔付\n":
    "# 品牌说明书 v0.1（演示）\n\n## 我们是谁\n海桥工业用品，帮澳大利亚和新西兰的小公司从中国买一次性防护用品。\n\n## 我们能做什么\n- 证书都可以查：CE / ISO 13485（每一批都确认证书是否还有效）\n- 稳定供货：有合作工厂，也有备选方案\n- 认真核对：规格、包装、一个柜能装多少、什么时候能交货\n\n## 我们说话的方式\n专业、平和、说具体的事。先讲事实，再谈价格。不夸大，也不答应做不到的事。\n\n## 哪些话不说\n- 除非真的是工厂，否则不说自己是工厂\n- 不编造客户案例、证书或检测结果\n- 没确认前，不答应交货时间、价格或赔钱\n",
  "ICP 一页纸（演示）": "理想客户一页纸（演示）",
  "# ICP 一页纸（演示）\n\n": "# 理想客户一页纸（演示）\n\n",
  "ICP 一页纸（演示）\n\n**目标客户**：澳新食品服务与医疗耗材分销商（SME，服务食品加工/餐饮/养老护理）。\n\n**正向条件**：有进口经验或明确进口计划；下游为食品/餐饮/养老；采购量可达到 MOQ。\n\n**反向排除**：仅本地零散补货；只接受本地库存一件代发；无合规要求。\n\n**采购动机**：稳定补货、合规文件、备用供应商。\n\n**待验证假设**：\n- 当前供应商交付问题是否真实且持续\n- 他们更在意稳定交期/合规，而不是最低价\n- Alex 的决策权限与内部推动力\n":
    "# 理想客户一页纸（演示）\n\n**我们想找的客户**：澳大利亚和新西兰卖餐饮服务用品和医疗耗材的经销商（中小企业，服务食品加工、餐饮或养老护理）。\n\n**什么情况合适**：已经进口过，或正打算进口；客户是食品加工、餐饮或养老护理；一次能订到我们的最少订量。\n\n**什么情况不合适**：只在本地小量补货；只卖本地仓库现货、一件也代发；不需要正规证书。\n\n**他们为什么买**：想稳定补货、要有正规证书、想多找一家备用供应商。\n\n**还需要确认的猜测**：\n- 现在的供应商是不是真的经常晚交货，而且一直没改好\n- 他们是不是更看重按时交货和正规证书，而不是最低价\n- Alex 能不能拍板，愿不愿意帮我们说话\n"
};

export function localizeDemoValue<T>(value: T, locale: "zh" | "en"): T {
  if (locale === "en") return translateStrings(value, { ...ZH_TO_EN, ...EN_POLISH }, "en") as T;
  return translateStrings(value, { ...EN_TO_ZH, ...ZH_POLISH }, "zh") as T;
}
