import type {
  Approval,
  Artifact,
  BrainRun,
  CaseRecord,
  Claim,
  Constitution,
  ContextPack,
  Entity,
  Event,
  Evidence,
  Goal,
  Memory,
  Policy,
  Relation,
  Task,
  Workspace
} from "./ontology.js";

/**
 * 合成演示数据。全部为虚构/演示用途；不得用于真实客户判断。
 */
export interface DemoSeed {
  workspace: Workspace;
  constitution: Constitution;
  goals: Goal[];
  entities: Entity[];
  relations: Relation[];
  claims: Claim[];
  evidence: Evidence[];
  events: Event[];
  tasks: Task[];
  artifacts: Artifact[];
  policies: Policy[];
  memories: Memory[];
  cases: CaseRecord[];
}

export const DEMO_WORKSPACE_ID = "ws_demo";
export const DEMO_ORG_ID = "ent_org";
export const DEMO_CONTACT_ID = "ent_contact";
export const DEMO_PRODUCT_ID = "ent_product";
export const DEMO_ICP_ID = "ent_icp";
export const DEMO_OPPORTUNITY_ID = "ent_opp";

export function createDemoSeed(): DemoSeed {
  const t0 = "2026-12-20T08:00:00.000Z";
  const updatedAt = "2026-12-30T08:00:00.000Z";
  const workspace: Workspace = {
    id: DEMO_WORKSPACE_ID,
    ownerId: "user_demo",
    name: "海桥工业用品（演示容器）",
    stage: "outreach",
    locale: "zh-CN",
    timezone: "Asia/Shanghai",
    plan: "free",
    status: "active",
    createdAt: t0,
    updatedAt
  };

  const constitution: Constitution = {
    workspaceId: DEMO_WORKSPACE_ID,
    mission: "帮助澳新中小批发商稳定采购合规、可追溯的一次性防护耗材。",
    values: ["先验证再承诺", "客户第一需求", "诚实透明", "长期复利"],
    riskTolerance: "medium",
    brandVoice: "专业、克制、具体；先给证据，再讲价格。",
    targetMarkets: ["澳大利亚", "新西兰"],
    commitments: ["报价注明有效期与假设", "交期报价留缓冲", "不承诺做不到的交期"],
    redLines: ["不伪造认证、客户案例或来源", "不自动对外承诺价格或交期"],
    successMetrics: ["每周有效触达 ≥ 5", "两周内验证 ≥ 1 个 ICP 假设", "30 天内获得 ≥ 1 个有效回复或报价机会"],
    preferredLanguage: "zh-CN",
    version: "0.1.0",
    updatedAt
  };

  const goals: Goal[] = [
    {
      id: "goal_1",
      workspaceId: DEMO_WORKSPACE_ID,
      parentId: null,
      title: "完成 20 家澳新目标公司首轮触达",
      type: "stage",
      metric: "有效触达数",
      target: "20",
      deadline: "2027-01-20",
      status: "active",
      priority: "P1",
      createdAt: t0,
      updatedAt
    },
    {
      id: "goal_2",
      workspaceId: DEMO_WORKSPACE_ID,
      parentId: "goal_1",
      title: "拿到首个食品服务耗材询盘/样品机会",
      type: "company",
      metric: "有效回复或样品机会",
      target: "1",
      deadline: "2027-02-15",
      status: "active",
      priority: "P1",
      createdAt: t0,
      updatedAt
    },
    {
      id: "goal_3",
      workspaceId: DEMO_WORKSPACE_ID,
      parentId: null,
      title: "验证产品/供应链/ICP 的初始假设",
      type: "experiment",
      status: "done",
      priority: "P2",
      createdAt: t0,
      updatedAt
    }
  ];

  const evidence: Evidence[] = [
    {
      id: "ev_website",
      workspaceId: DEMO_WORKSPACE_ID,
      sourceType: "website",
      title: "Southern Cross Safety Supplies — 官网摘要（演示）",
      sourceUrl: "https://example.com/demo-buyer",
      excerpt:
        "Demo evidence (synthetic): Southern Cross Safety Supplies distributes safety and hygiene consumables to food-service and aged-care customers across Australia.",
      retrievedAt: "2026-12-22T03:10:00.000Z",
      validAt: "2026-12-22",
      confidence: "medium",
      freshness: "fresh",
      privacy: "public",
      createdBy: "ai",
      createdAt: "2026-12-22T03:10:00.000Z"
    },
    {
      id: "ev_note",
      workspaceId: DEMO_WORKSPACE_ID,
      sourceType: "interview",
      title: "行业展现场记录（演示）",
      excerpt:
        "Demo note (synthetic): At the ANZ trade fair, Alex mentioned that the current nitrile glove supplier missed two deliveries last quarter and that CE documentation is important for their aged-care customers.",
      retrievedAt: "2026-12-21T09:00:00.000Z",
      confidence: "medium",
      freshness: "aging",
      privacy: "internal",
      createdBy: "human",
      createdAt: "2026-12-21T09:00:00.000Z"
    },
    {
      id: "ev_email",
      workspaceId: DEMO_WORKSPACE_ID,
      sourceType: "email",
      title: "首轮询盘邮件（演示）",
      excerpt:
        "Demo email (synthetic): We are evaluating a second supplier for food-grade nitrile gloves. Please share MOQ, lead time and CE documentation. — Alex Morgan",
      retrievedAt: "2026-12-22T05:20:00.000Z",
      confidence: "medium",
      freshness: "fresh",
      privacy: "confidential",
      createdBy: "human",
      createdAt: "2026-12-22T05:20:00.000Z"
    },
    {
      id: "ev_cert",
      workspaceId: DEMO_WORKSPACE_ID,
      sourceType: "pdf",
      title: "认证文件清单（演示）",
      excerpt: "Demo certificate list: CE, ISO 13485. Expiry dates still need to be confirmed with the factory.",
      retrievedAt: "2026-12-23T02:00:00.000Z",
      confidence: "low",
      freshness: "aging",
      privacy: "internal",
      createdBy: "ai",
      createdAt: "2026-12-23T02:00:00.000Z"
    }
  ];

  const entities: Entity[] = [
    {
      id: DEMO_PRODUCT_ID,
      workspaceId: DEMO_WORKSPACE_ID,
      type: "product",
      name: "食品级一次性丁腈手套",
      summary: "面向食品加工与餐饮渠道的 powder-free 丁腈手套；演示产品资料，价格与认证仅作 demo。",
      attributes: {
        sku: "HQ-NG-F01",
        category: "PPE / Disposable Gloves",
        materials: "Nitrile Butadiene Rubber (NBR)",
        specs: ["Powder-free", "Textured fingertips", "100 pcs/box", "10 boxes/carton"],
        applications: ["Food processing", "Food service", "Aged care hygiene"],
        packaging: "100 pcs/box; 10 boxes/carton",
        moq: "300 cartons",
        leadTime: "25 days",
        certifications: ["CE", "ISO 13485"],
        priceRange: "USD 4.20–5.80 / box (FOB Ningbo, demo only)",
        costModel: { factoryPrice: "USD 3.90 / box", packaging: "USD 0.15 / box", inland: "USD 0.08 / box" }
      },
      status: "researched",
      confidence: "medium",
      evidenceIds: ["ev_cert", "ev_note"],
      tags: ["PPE", "nitrile", "demo"],
      createdAt: t0,
      updatedAt,
      version: 1
    },
    {
      id: "ent_supplier",
      workspaceId: DEMO_WORKSPACE_ID,
      type: "supplier",
      name: "华东匿名合作工厂（演示）",
      summary: "具备丁腈手套 OEM 能力的演示合作工厂；需核验证书有效期与旺季产能。",
      attributes: {
        organizationName: "华东匿名合作工厂",
        capability: "Nitrile glove OEM; 4 production lines",
        certifications: ["CE", "ISO 13485"],
        leadTime: "25 days",
        moq: "300 cartons",
        contacts: ["工厂业务部（演示）"],
        reliability: "Sample order completed; second source not yet validated",
        risks: ["Peak-season capacity", "Certificate expiry needs confirmation"]
      },
      status: "researched",
      confidence: "medium",
      evidenceIds: ["ev_cert"],
      tags: ["factory", "OEM", "demo"],
      createdAt: t0,
      updatedAt,
      version: 1
    },
    {
      id: DEMO_ICP_ID,
      workspaceId: DEMO_WORKSPACE_ID,
      type: "icp",
      name: "澳新食品服务与医疗耗材分销商",
      summary: "具有进口经验、服务食品加工/餐饮/养老护理客户、单次采购可达到 MOQ 的中小型分销商。",
      attributes: {
        positiveCriteria: ["有进口经验或明确进口计划", "下游为食品加工、餐饮或养老护理", "单次采购可达到 MOQ"],
        negativeCriteria: ["仅做本地零散补货", "只接受本地库存一件代发", "没有合规文件要求"],
        purchasingLogic: "经销流通",
        motivation: "稳定补货、合规文件、备用供应商",
        decisionRoles: ["采购经理", "质量/合规负责人", "业务负责人"],
        decisionStage: "需求验证 / 备选供应商评估",
        journey: ["官网/展会/搜索", "索要规格与认证", "样品/小批量测试", "试单", "常规采购"],
        hypotheses: ["他们更关心稳定交期与合规文件，而不是绝对最低价", "现有供应商的交付问题可能创造二供窗口"]
      },
      status: "researched",
      confidence: "medium",
      evidenceIds: ["ev_website", "ev_note"],
      tags: ["ANZ", "distributor", "food-service"],
      createdAt: t0,
      updatedAt,
      version: 1
    },
    {
      id: DEMO_ORG_ID,
      workspaceId: DEMO_WORKSPACE_ID,
      type: "organization",
      name: "Southern Cross Safety Supplies (Demo)",
      summary: "澳大利亚中小型安全与卫生耗材分销商，服务食品服务与养老护理客户（演示数据）。",
      attributes: {
        country: "Australia",
        region: "ANZ",
        size: "SME, 20–50 employees",
        type: "Distributor",
        channels: ["Food service distributors", "Aged-care facilities"],
        website: "https://example.com/demo-buyer",
        brands: "Own label + third-party brands",
        imports: "Existing importer (demo assumption; to verify)",
        notes: "Alex mentioned delivery misses and CE documentation requirements (demo)."
      },
      status: "researched",
      confidence: "medium",
      evidenceIds: ["ev_website", "ev_note"],
      tags: ["ANZ", "distributor", "demo"],
      createdAt: t0,
      updatedAt,
      version: 1
    },
    {
      id: DEMO_CONTACT_ID,
      workspaceId: DEMO_WORKSPACE_ID,
      type: "contact",
      name: "Alex Morgan (Demo)",
      summary: "采购经理（演示联系人）；关注 MOQ、交期与 CE 文件；是否最终决策人待确认。",
      attributes: {
        role: "Procurement Manager",
        email: "alex.morgan@example.com",
        emailStatus: "unverified",
        linkedin: "https://example.com/in/demo-alex",
        decisionPower: "influencer",
        concerns: ["MOQ", "Lead time", "CE documentation"],
        preferredChannel: "email",
        notes: "Demo persona; replace with consent-based real contact before outreach."
      },
      status: "new",
      confidence: "medium",
      evidenceIds: ["ev_email", "ev_note"],
      tags: ["demo", "procurement"],
      createdAt: t0,
      updatedAt,
      version: 1
    },
    {
      id: DEMO_OPPORTUNITY_ID,
      workspaceId: DEMO_WORKSPACE_ID,
      type: "opportunity",
      name: "澳新渠道首轮询价：丁腈手套",
      summary: "客户正在评估第二供应商；已询问 MOQ、交期与 CE 文件（演示）。",
      attributes: {
        source: "inbound email (demo)",
        productId: DEMO_PRODUCT_ID,
        contactId: DEMO_CONTACT_ID,
        quantity: "600 cartons",
        tradeTerm: "FOB Ningbo",
        stage: "qualified",
        likelihood: "medium",
        targetPrice: "USD 4.80 / box (demo)",
        notes: "Second-supplier window; CE documentation is a key concern."
      },
      status: "qualified",
      confidence: "medium",
      evidenceIds: ["ev_email", "ev_note"],
      tags: ["demo", "inquiry", "opportunity"],
      createdAt: "2026-12-22T05:30:00.000Z",
      updatedAt,
      version: 1
    },
    {
      id: "ent_quote",
      workspaceId: DEMO_WORKSPACE_ID,
      type: "quote",
      name: "演示报价：600 箱丁腈手套",
      summary: "FOB Ningbo 演示报价；付款方式与交期需审批后才能对外。",
      attributes: {
        opportunityId: DEMO_OPPORTUNITY_ID,
        productId: DEMO_PRODUCT_ID,
        tradeTerm: "FOB Ningbo",
        price: "USD 5.10 / box",
        costBreakdown: { factoryPrice: "USD 3.90", packaging: "USD 0.15", inland: "USD 0.08" },
        margin: "approx. 14.7% before other costs (demo)",
        paymentTerms: "30% T/T deposit, 70% before shipment",
        deliveryTerms: "25–30 days after deposit and artwork confirmation",
        validity: "15 days",
        assumptions: ["Raw material stable", "Ocean freight and destination charges excluded"]
      },
      status: "draft",
      confidence: "low",
      evidenceIds: ["ev_cert"],
      tags: ["quote", "demo"],
      createdAt: "2026-12-24T06:00:00.000Z",
      updatedAt,
      version: 1
    }
  ];

  const relations: Relation[] = [
    {
      id: "rel_supplies",
      workspaceId: DEMO_WORKSPACE_ID,
      fromId: "ent_supplier",
      type: "supplies",
      toId: DEMO_PRODUCT_ID,
      confidence: "medium",
      evidenceIds: ["ev_cert"],
      attributes: {},
      createdAt: t0
    },
    {
      id: "rel_icp_targets",
      workspaceId: DEMO_WORKSPACE_ID,
      fromId: DEMO_ICP_ID,
      type: "targets",
      toId: DEMO_ORG_ID,
      confidence: "medium",
      evidenceIds: ["ev_website"],
      attributes: {},
      createdAt: t0
    },
    {
      id: "rel_contact_org",
      workspaceId: DEMO_WORKSPACE_ID,
      fromId: DEMO_CONTACT_ID,
      type: "works_at",
      toId: DEMO_ORG_ID,
      label: "Procurement Manager",
      confidence: "medium",
      evidenceIds: ["ev_email"],
      attributes: {},
      createdAt: t0
    },
    {
      id: "rel_opp_product",
      workspaceId: DEMO_WORKSPACE_ID,
      fromId: DEMO_OPPORTUNITY_ID,
      type: "about",
      toId: DEMO_PRODUCT_ID,
      confidence: "medium",
      evidenceIds: ["ev_email"],
      attributes: {},
      createdAt: t0
    },
    {
      id: "rel_opp_contact",
      workspaceId: DEMO_WORKSPACE_ID,
      fromId: DEMO_OPPORTUNITY_ID,
      type: "primary_contact",
      toId: DEMO_CONTACT_ID,
      confidence: "medium",
      evidenceIds: ["ev_email"],
      attributes: {},
      createdAt: t0
    },
    {
      id: "rel_quote_opp",
      workspaceId: DEMO_WORKSPACE_ID,
      fromId: "ent_quote",
      type: "for",
      toId: DEMO_OPPORTUNITY_ID,
      confidence: "medium",
      evidenceIds: [],
      attributes: {},
      createdAt: "2026-12-24T06:00:00.000Z"
    }
  ];

  const claims: Claim[] = [
    {
      id: "clm_fact_org_1",
      workspaceId: DEMO_WORKSPACE_ID,
      entityId: DEMO_ORG_ID,
      predicate: "服务客户",
      value: "食品服务与养老护理客户（演示）",
      status: "fact",
      confidence: "medium",
      evidenceIds: ["ev_website"],
      createdBy: "ai",
      createdAt: "2026-12-22T03:10:00.000Z"
    },
    {
      id: "clm_assumption_1",
      workspaceId: DEMO_WORKSPACE_ID,
      entityId: DEMO_ORG_ID,
      predicate: "采购动机",
      value: "正在评估第二供应商（演示推断）",
      status: "assumption",
      confidence: "medium",
      evidenceIds: ["ev_note", "ev_email"],
      createdBy: "ai",
      createdAt: "2026-12-22T06:00:00.000Z"
    },
    {
      id: "clm_unknown_1",
      workspaceId: DEMO_WORKSPACE_ID,
      entityId: DEMO_ORG_ID,
      predicate: "当前供应商与合同到期时间",
      value: "",
      status: "unknown",
      confidence: "low",
      evidenceIds: [],
      createdBy: "ai",
      createdAt: "2026-12-22T06:00:00.000Z"
    },
    {
      id: "clm_unknown_2",
      workspaceId: DEMO_WORKSPACE_ID,
      entityId: DEMO_CONTACT_ID,
      predicate: "决策权限",
      value: "Alex 是否为最终决策人待确认（演示）",
      status: "unknown",
      confidence: "low",
      evidenceIds: [],
      createdBy: "ai",
      createdAt: "2026-12-22T06:00:00.000Z"
    },
    {
      id: "clm_fact_contact_1",
      workspaceId: DEMO_WORKSPACE_ID,
      entityId: DEMO_CONTACT_ID,
      predicate: "职位",
      value: "Procurement Manager（演示）",
      status: "fact",
      confidence: "medium",
      evidenceIds: ["ev_email", "ev_note"],
      createdBy: "human",
      createdAt: "2026-12-22T06:00:00.000Z"
    },
    {
      id: "clm_unknown_3",
      workspaceId: DEMO_WORKSPACE_ID,
      entityId: DEMO_PRODUCT_ID,
      predicate: "证书有效期",
      value: "CE / ISO 13485 证书有效期需向工厂核验（演示）",
      status: "unknown",
      confidence: "low",
      evidenceIds: ["ev_cert"],
      createdBy: "ai",
      createdAt: "2026-12-23T02:10:00.000Z"
    }
  ];

  const events: Event[] = [
    {
      id: "evt_1",
      workspaceId: DEMO_WORKSPACE_ID,
      eventType: "inquiry_received",
      actorId: DEMO_CONTACT_ID,
      objectIds: [DEMO_OPPORTUNITY_ID, DEMO_CONTACT_ID, DEMO_ORG_ID],
      payload: {
        summary: "Alex 发来首轮询价，询问 MOQ、交期与 CE 文件（演示事件）。",
        channel: "email"
      },
      occurredAt: "2026-12-22T05:30:00.000Z",
      source: "workbench_seed",
      evidenceIds: ["ev_email"],
      importance: 4,
      status: "recorded",
      createdAt: "2026-12-22T05:30:00.000Z"
    },
    {
      id: "evt_2",
      workspaceId: DEMO_WORKSPACE_ID,
      eventType: "research_completed",
      actorId: "ai",
      objectIds: [DEMO_ORG_ID, DEMO_ICP_ID],
      payload: { summary: "完成客户官网/展会记录的初步背调；仍需核验供应商与决策权限（演示）。" },
      occurredAt: "2026-12-22T06:10:00.000Z",
      source: "workbench_seed",
      evidenceIds: ["ev_website", "ev_note"],
      importance: 3,
      status: "recorded",
      createdAt: "2026-12-22T06:10:00.000Z"
    },
    {
      id: "evt_3",
      workspaceId: DEMO_WORKSPACE_ID,
      eventType: "quote_requested",
      actorId: DEMO_CONTACT_ID,
      objectIds: [DEMO_OPPORTUNITY_ID, DEMO_PRODUCT_ID],
      payload: { summary: "客户希望收到 600 箱 FOB 报价与交期（演示）。" },
      occurredAt: "2026-12-24T05:50:00.000Z",
      source: "workbench_seed",
      evidenceIds: ["ev_email"],
      importance: 3,
      status: "recorded",
      createdAt: "2026-12-24T05:50:00.000Z"
    }
  ];

  const tasks: Task[] = [
    {
      id: "task_1",
      workspaceId: DEMO_WORKSPACE_ID,
      goalId: "goal_2",
      title: "确认 CE / ISO 13485 证书有效期与 MOQ",
      description: "向工厂核验证书有效期、证书范围与旺季产能；结果写入 Product/Supplier 卡并更新证据。",
      status: "todo",
      owner: "user",
      dueAt: "2027-01-03",
      capabilityId: "web_research",
      parentObjectId: DEMO_PRODUCT_ID,
      outputIds: [],
      createdAt: t0,
      updatedAt
    },
    {
      id: "task_2",
      workspaceId: DEMO_WORKSPACE_ID,
      goalId: "goal_1",
      title: "补全 20 家澳新目标公司清单",
      description: "优先找服务食品服务/养老护理、有进口经验的澳新分销商；记录来源与待验证假设。",
      status: "in_progress",
      owner: "user",
      dueAt: "2027-01-10",
      capabilityId: "web_research",
      parentObjectId: DEMO_ICP_ID,
      outputIds: [],
      createdAt: t0,
      updatedAt
    }
  ];

  const artifacts: Artifact[] = [
    {
      id: "art_brand",
      workspaceId: DEMO_WORKSPACE_ID,
      type: "brand_guide",
      title: "Brand Guide v0.1（演示）",
      content:
        "# Brand Guide v0.1（演示）\n\n" +
        "## 我们是谁\n海桥工业用品，专注澳新市场的一次性防护耗材供应与整合。\n\n" +
        "## 我们的价值\n- 合规文件可追溯：CE / ISO 13485（有效期需随批核验）\n- 稳定补货：合作工厂 + 备选方案\n- 专业核对：规格、包装、单柜装载与交期\n\n" +
        "## 语气\n专业、克制、具体；先给证据，再讲价格；不夸大、不承诺做不到的事。\n\n" +
        "## 不说什么\n- 不称自己是工厂，除非证据与身份一致\n- 不伪造客户案例/证书/检测结果\n- 不承诺未经确认的交期、价格或赔付\n",
      format: "markdown",
      version: 1,
      sourceIds: ["ev_cert"],
      citations: ["ev_cert"],
      status: "approved",
      meta: { demo: true },
      createdAt: "2026-12-23T09:00:00.000Z",
      updatedAt
    },
    {
      id: "art_icp",
      workspaceId: DEMO_WORKSPACE_ID,
      type: "icp_one_pager",
      title: "ICP 一页纸（演示）",
      content:
        "# ICP 一页纸（演示）\n\n" +
        "**目标客户**：澳新食品服务与医疗耗材分销商（SME，服务食品加工/餐饮/养老护理）。\n\n" +
        "**正向条件**：有进口经验或明确进口计划；下游为食品/餐饮/养老；采购量可达到 MOQ。\n\n" +
        "**反向排除**：仅本地零散补货；只接受本地库存一件代发；无合规要求。\n\n" +
        "**采购动机**：稳定补货、合规文件、备用供应商。\n\n" +
        "**待验证假设**：\n- 当前供应商交付问题是否真实且持续\n- 他们更在意稳定交期/合规，而不是最低价\n- Alex 的决策权限与内部推动力\n",
      format: "markdown",
      version: 1,
      sourceIds: ["ev_website", "ev_note"],
      citations: ["ev_website", "ev_note"],
      status: "draft",
      meta: { demo: true },
      createdAt: "2026-12-23T10:00:00.000Z",
      updatedAt
    }
  ];

  const policies: Policy[] = [
    {
      id: "pol_redline_1",
      workspaceId: DEMO_WORKSPACE_ID,
      scope: "workspace",
      rule: "不伪造认证、客户案例或来源；无证据的内容必须标注为假设/未知。",
      type: "redline",
      active: true,
      createdAt: t0
    },
    {
      id: "pol_approval_1",
      workspaceId: DEMO_WORKSPACE_ID,
      scope: "workspace",
      rule: "所有对外发送、报价、交期/付款承诺必须经人审批；AI 只准备草稿。",
      type: "approval",
      active: true,
      createdAt: t0
    },
    {
      id: "pol_pref_1",
      workspaceId: DEMO_WORKSPACE_ID,
      scope: "workspace",
      rule: "报价必须同时标注有效期、汇率/运费假设与待确认项。",
      type: "preference",
      active: true,
      createdAt: t0
    }
  ];

  const memories: Memory[] = [
    {
      id: "mem_1",
      workspaceId: DEMO_WORKSPACE_ID,
      type: "relational",
      title: "Alex 的交付痛点（演示）",
      content: "Alex 在展会提到现有丁腈手套供应商上季度两次延迟交付；CE 文件对他们的养老护理客户很重要。",
      sourceIds: ["ev_note"],
      confidence: "medium",
      privacy: "internal",
      userVisible: true,
      createdAt: "2026-12-22T06:20:00.000Z"
    },
    {
      id: "mem_2",
      workspaceId: DEMO_WORKSPACE_ID,
      type: "semantic",
      title: "演示产品关键卖点",
      content: "food-grade nitrile gloves：powder-free、textured fingertips、CE / ISO 13485（需核验有效期）、MOQ 300 cartons、lead time 25 days。",
      sourceIds: ["ev_cert"],
      confidence: "medium",
      privacy: "internal",
      userVisible: true,
      createdAt: "2026-12-23T02:30:00.000Z"
    }
  ];

  const cases: CaseRecord[] = [
    {
      id: "case_demo_1",
      workspaceId: DEMO_WORKSPACE_ID,
      title: "演示案例：不要把关系当作价格竞争力",
      situation: "一个合作多年的老客户表示竞品报价低 13%，供应商只解释关系、仅小幅降价，未核实客户真实需求，最终把老品订单转给竞品。",
      actors: ["老客户采购", "业务员", "竞品供应商"],
      options: [
        {
          id: "opt_1",
          label: "只讲关系、不跟进新需求",
          description: "依赖旧关系，认为客户不会换供应商。",
          costs: ["误判客户真实动机", "错失价格/方案窗口"],
          risks: ["客户转单", "被当作可替代供应商"],
          recommended: false
        },
        {
          id: "opt_2",
          label: "核实竞品报价与客户真实痛点，重做方案",
          description: "验证报价是否真实；对齐客户需求；在利润内给可执行方案。",
          costs: ["需要更多沟通与时间"],
          risks: ["仍可能失去订单，但更早止损/学习"],
          recommended: true
        }
      ],
      chosenOption: "opt_1",
      constraints: ["产品同质化、无独家价值", "客户长期关系"],
      costs: ["失去大订单", "关系仍在但信任受损"],
      outcome: "老品订单转给竞品，后因市场/库存/运费变化未能挽回。",
      lesson: "关系是加分，不是价格的替代品；客户第一需求与真实竞品信息必须验证；成功不可复制，失败模式更可复用。",
      tags: ["价格异议", "B2B", "失败案例", "演示"],
      confidence: "medium",
      anonymized: true,
      createdAt: "2026-12-29T04:00:00.000Z"
    }
  ];

  return {
    workspace,
    constitution,
    goals,
    entities,
    relations,
    claims,
    evidence,
    events,
    tasks,
    artifacts,
    policies,
    memories,
    cases
  };
}
