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
  /** UI/system metadata language. The buyer-facing email remains English in Sprint 0. */
  locale?: "zh" | "en";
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
  const en = input.locale === "en";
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
    "This is a demo draft based only on the information saved here. Guesses are marked in the check panel. Do not send without human review."
  ].join("\n");

  const artifact: Artifact = {
    id: randomUUID(),
    workspaceId: context.workspaceId,
    type: "outreach_draft",
    title: en ? `Email draft for ${contactName}` : `给 ${contactName} 的开发信草稿`,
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
        en ? "We still need to confirm the certificates and whether the factory can finish on time." : "证书是否有效、工厂能不能按时做完，还需要确认。",
        en
          ? "This is a demo draft written with fixed rules, not by an outside AI service."
          : "这封邮件是按固定规则写的演示草稿，不是外面的 AI 写的。"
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
    title: en ? `Please check: email for ${contactName}` : `请确认：给 ${contactName} 的开发信`,
    summary: en
      ? "Little Whale wrote this draft from the saved information. If you say yes, this only records your choice; no email is sent."
      : "这是小鲸按现有资料写的草稿。你同意后，这里只会记下你的决定，不会真的发邮件。",
    riskLevel: "L2",
    reversibility: "partially_reversible",
    payload: {
      toName: contactName,
      toEmail: (contact?.attributes?.email as string | undefined) ?? "",
      subject,
      body,
      artifactId: artifact.id,
      uiLocale: input.locale ?? "zh",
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
    title: en ? `Check for a reply from ${contactName} in 4 days` : `4 天后再看看 ${contactName} 有没有回信`,
    description: en
      ? "If there is no reply, check that you reached the right person and that the email arrived, then try a new angle with a reason behind it. Do not keep asking 'did you get it?'."
      : "如果没有回信，先看看是不是找对了人、邮件有没有送到，再换一个有依据的说法。不要一直问“收到了吗”。",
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

  const warnings = en
    ? [
        "Certificate validity, factory capacity, and whether Alex can make the final call are still unknown.",
        "This is a demo draft written with fixed rules. No outside AI was called. Please check it before sending."
      ]
    : [
        "证书是否有效、工厂能不能按时做完，以及 Alex 能不能拍板，这三件事还不知道。",
        "这是按固定规则写的演示草稿，没有调用外面的 AI。发送前请再检查一遍。"
      ];

  return {
    summary: en
      ? `Wrote an email draft for ${contactName} from the saved information and put it in Needs your OK. It only mentions things in the saved information and makes no price or delivery promise.`
      : `已经按现有资料给 ${contactName} 写好一封开发信草稿，并把它放进了“待我确认”。草稿只提到资料里有的事，没有承诺价格或交货时间。`,
    artifact,
    approval,
    followUpTask,
    usedEvidenceIds,
    warnings
  };
}
