import { randomUUID } from "node:crypto";
import type {
  Approval,
  Artifact,
  CaseRecord,
  Constitution,
  ContextPack,
  Entity,
  Evidence,
  Task
} from "../ontology.js";

export interface OutreachWriterInput {
  context: ContextPack;
  now?: string;
  language?: "en" | "zh";
}

export interface OutreachWriterOutput {
  summary: string;
  artifact: Artifact;
  approval: Approval;
  followUpTask: Task;
  usedEvidenceIds: string[];
  warnings: string[];
}

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function firstSentence(text: string): string {
  const cleaned = text.replace(/\s+/g, " ").trim();
  const match = cleaned.match(/^(.{0,160}?[.!?。！？])(?:\s|$)/);
  return (match?.[1] ?? cleaned.slice(0, 160)).trim();
}

function firstName(name: string): string {
  return name.replace(/\s*\(.*?\)\s*/g, "").split(/\s+/)[0] || name;
}

/**
 * Sprint 0 的 deterministic reference capability。
 * 这不是 LLM 生成：它从 ContextPack 中可追溯的事实/证据/假设组合出一封可审阅的开发信草稿，
 * 目的是验证 Context -> Capability -> Artifact -> Approval -> Trace 的纵向闭环。
 */
export function runOutreachWriter(input: OutreachWriterInput): OutreachWriterOutput {
  const now = input.now ?? new Date().toISOString();
  const context = input.context;
  const entities = asArray<Entity>(context.sections.entities);
  const evidence = asArray<Evidence>(context.sections.evidence);
  const cases = asArray<CaseRecord>(context.sections.cases);
  const constitution = context.sections.constitution as Constitution | undefined;

  const contact = entities.find((entity) => entity.type === "contact");
  const organization = entities.find((entity) => entity.type === "organization");
  const product = entities.find((entity) => entity.type === "product");
  const opportunity = entities.find((entity) => entity.type === "opportunity");
  const usedEvidence = evidence.filter((item) => !item.privacy || item.privacy !== "confidential" || item.id === "ev_email");
  const usedEvidenceIds = usedEvidence.map((item) => item.id);

  const contactName = contact?.name ?? "there";
  const orgName = organization?.name ?? "your team";
  const productName = product?.name ?? "our product";
  const country =
    (organization?.attributes?.country as string | undefined) ?? "your market";
  const role = (contact?.attributes?.role as string | undefined) ?? "your team";
  const targetQuantity =
    (opportunity?.attributes?.quantity as string | undefined) ?? "a trial order";
  const productAttributes = product?.attributes ?? {};
  const specs = Array.isArray(productAttributes.specs)
    ? (productAttributes.specs as string[]).join("; ")
    : "specification sheet available on request";
  const certifications = Array.isArray(productAttributes.certifications)
    ? (productAttributes.certifications as string[]).join(" / ")
    : "compliance documents";
  const brandVoice = constitution?.brandVoice ?? "professional, concise and evidence-led";

  // Only use facts explicitly present in the context; mark inference as an assumption in warnings.
  const orgFact = organization?.summary ?? "a distributor in your market";
  const evidenceHook = firstSentence(
    evidence.find((item) => item.sourceType === "interview")?.excerpt ??
      evidence.find((item) => item.sourceType === "website")?.excerpt ??
      "We understand that consistency and documentation matter to your team."
  );
  const caseHint = cases[0]
    ? `We keep the same discipline in our own work: ${cases[0].lesson}`
    : "We prefer to confirm details before making commitments.";

  const subject = `${productName} — ${targetQuantity} evaluation & documentation for ${orgName}`;
  const body = [
    `Hi ${firstName(contactName)},`,
    "",
    `I am reaching out because ${orgName} supplies ${country} customers through ${role.toLowerCase()} channels. ${evidenceHook}`,
    "",
    `We are a China-based supplier of ${productName}. For your ${targetQuantity} evaluation, we can share:`,
    `- Specifications: ${specs}`,
    `- Documentation: ${certifications} copies (validity to be confirmed with the factory)`,
    `- MOQ / lead time: to be confirmed in a one-page quote with explicit assumptions`,
    "",
    `${caseHint}`,
    "",
    `Would it be useful if I sent a one-page spec sheet and a sample plan for your ${targetQuantity} evaluation? I can also confirm the certificate validity and lead time before any commitment.`,
    "",
    "Best regards,",
    "[Your name]",
    "Haiqiao Industrial Supply",
    "",
    "—",
    "This is a deterministic Sprint 0 draft. Facts above are limited to the attached workspace context; assumptions are flagged in the decision panel. Do not send without human review."
  ].join("\n");

  const artifact: Artifact = {
    id: randomUUID(),
    workspaceId: context.workspaceId,
    type: "outreach_draft",
    title: `开发信草稿｜${contactName}`,
    content: `Subject: ${subject}\n\n${body}`,
    format: "email",
    version: 1,
    parentObjectType: "contact",
    parentObjectId: contact?.id,
    sourceIds: usedEvidenceIds,
    citations: usedEvidenceIds,
    status: "needs_review",
    meta: {
      capabilityId: "outreach_writer",
      target: { contact: contact?.id, organization: organization?.id, product: product?.id, opportunity: opportunity?.id },
      language: input.language ?? "en",
      tone: brandVoice,
      demo: true,
      warnings: [
        "证书有效期与工厂产能仍待确认。",
        "The email is a Sprint 0 deterministic draft, not an LLM output."
      ]
    },
    createdAt: now,
    updatedAt: now
  };

  const approval: Approval = {
    id: randomUUID(),
    workspaceId: context.workspaceId,
    runId: context.taskId,
    actionType: "email_send",
    title: `审批开发信草稿：${contactName}`,
    summary: "审批后进入可发送状态；Sprint 0 仅记录批准，不实际发送邮件。",
    riskLevel: "L2",
    reversibility: "partially_reversible",
    payload: {
      toName: contactName,
      toEmail: (contact?.attributes?.email as string | undefined) ?? "",
      subject,
      body,
      artifactId: artifact.id,
      demo: true
    },
    evidenceIds: usedEvidenceIds,
    status: "pending",
    requestedBy: "ai",
    createdAt: now
  };

  const followUpTask: Task = {
    id: randomUUID(),
    workspaceId: context.workspaceId,
    goalId: "goal_1",
    title: `跟进 ${contactName}：4 天后确认是否收到`,
    description: "若未回复，检查是否找对人、邮件是否送达，并换一个有证据的切入点；不要重复追问“收到了吗”。",
    status: "todo",
    owner: "user",
    dueAt: new Date(new Date(now).getTime() + 4 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    capabilityId: "outreach_writer",
    parentObjectId: contact?.id,
    outputIds: [artifact.id],
    approvalId: approval.id,
    createdAt: now,
    updatedAt: now
  };

  const warnings = [
    "证书有效期、工厂产能与 Alex 的决策权限仍是未知项。",
    "这是 deterministic reference draft；未调用外部模型，发送前需人工确认。"
  ];

  return {
    summary: `已基于当前上下文生成给 ${contactName} 的开发信草稿，并创建待审批动作。草稿优先回应公开证据中提到的交付与合规关切；不承诺价格/交期。`,
    artifact,
    approval,
    followUpTask,
    usedEvidenceIds,
    warnings
  };
}
