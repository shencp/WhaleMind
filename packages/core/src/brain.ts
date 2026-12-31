import { randomUUID } from "node:crypto";
import { runOutreachWriter } from "./capabilities/outreach-writer.js";
import { buildContextPack, type ContextSource } from "./context.js";
import { localizeDemoValue } from "./demo-i18n.js";
import type { Approval, Artifact, BrainRun, BrainRunState, Event, Task } from "./ontology.js";
import { DEMO_CONTACT_ID, DEMO_ICP_ID, DEMO_OPPORTUNITY_ID, DEMO_ORG_ID, DEMO_PRODUCT_ID, DEMO_WORKSPACE_ID } from "./seed.js";
import type { WorkbenchStore } from "./store.js";

export interface RunOutreachOptions {
  workspaceId?: string;
  focusEntityIds?: string[];
  taskTitle?: string;
  now?: string;
  locale?: "zh" | "en";
}

export interface BrainTaskResult {
  run: BrainRun;
  contextPackId: string;
  artifact: Artifact;
  approval: Approval;
  followUpTask: Task;
  events: Event[];
  summary: string;
  warnings: string[];
}

function loadContextSource(store: WorkbenchStore, workspaceId: string, locale?: "zh" | "en"): ContextSource {
  const workspace = store.getWorkspace(workspaceId);
  if (!workspace) throw new Error(`Workspace not found: ${workspaceId}`);
  const source: ContextSource = {
    workspace,
    constitution: store.getConstitution(workspaceId),
    entities: store.listEntities(workspaceId),
    relations: store.listRelations(workspaceId),
    claims: store.listClaims(workspaceId),
    evidence: store.listEvidence(workspaceId),
    events: store.listEvents(workspaceId),
    cases: store.listCases(workspaceId),
    policies: store.listPolicies(workspaceId)
  };
  return locale === "en" ? localizeDemoValue(source, "en") : source;
}

function makeEvent(
  workspaceId: string,
  eventType: Event["eventType"],
  objectIds: string[],
  payload: Record<string, unknown>,
  now: string,
  actorId = "ai",
  importance = 3,
  evidenceIds: string[] = []
): Event {
  return {
    id: randomUUID(),
    workspaceId,
    eventType,
    actorId,
    objectIds,
    payload,
    occurredAt: now,
    source: "brain",
    evidenceIds,
    importance,
    status: "recorded",
    createdAt: now
  };
}

/**
 * Sprint 0 walking skeleton:
 * ContextPack → deterministic outreach_writer → Artifact → L2 Approval → BrainRun trace/events。
 * 真正 LLM 调用、web_research、quote_advisor 在后续 Sprint 接入；此函数不自动发送/承诺任何外部动作。
 */
export function runOutreachTask(store: WorkbenchStore, options: RunOutreachOptions = {}): BrainTaskResult {
  const workspaceId = options.workspaceId ?? DEMO_WORKSPACE_ID;
  const now = options.now ?? new Date().toISOString();
  const en = options.locale === "en";
  const taskId = randomUUID();
  const runId = randomUUID();
  const focusEntityIds = options.focusEntityIds ?? [
    DEMO_ORG_ID,
    DEMO_CONTACT_ID,
    DEMO_PRODUCT_ID,
    DEMO_ICP_ID,
    DEMO_OPPORTUNITY_ID
  ];

  const source = loadContextSource(store, workspaceId, options.locale);
  const taskTitle = options.taskTitle ?? (en ? "Write the first outreach email draft" : "写第一封开发信草稿");

  const contextPack = buildContextPack({
    id: randomUUID(),
    taskId,
    goal: en
      ? "Write a first email draft for this contact from the saved information. Do not promise a price or delivery date. Ask for your OK before anything is sent."
      : "根据现有资料，为这位联系人写一封开发信草稿。不要承诺价格或交货时间，写完后先请你确认。",
    capabilityId: "outreach_writer",
    focusEntityIds,
    source,
    now,
    locale: options.locale
  });
  store.putContextPack(contextPack);

  const trace: BrainRun["trace"] = [];
  const push = (state: BrainRunState, note: string) => trace.push({ state, at: now, note });

  push("triggered", en ? "You pressed the button. Little Whale is starting." : "你点了按钮，小鲸开始工作。");
  push("orient", en ? "Little Whale read the company info, contacts, products, sources, and rules." : "小鲸把公司资料、联系人、产品、依据和规则都看了一遍。");
  push("frame", en ? "Set the goal: use only the saved information, do not make things up, and do not send anything." : "先定好目标：只用现有资料，不乱编，不自己把邮件发出去。");
  push(
    "recall_research",
    en
      ? `Gathered the info: ${contextPack.sections.entities.length} item(s), ${contextPack.sections.claims.length} fact(s) or guess(es), ${contextPack.sections.evidence.length} source(s), and ${contextPack.sections.cases.length} case(s).`
      : `整理好了资料：${contextPack.sections.entities.length} 条资料、${contextPack.sections.claims.length} 条已知或猜测、${contextPack.sections.evidence.length} 份依据、${contextPack.sections.cases.length} 个案例。`
  );
  push("plan", en ? "Three steps: write a draft, ask for your OK, and check back in 4 days for a reply." : "打算做三件事：写一封草稿、请你确认、安排 4 天后再看看有没有回信。");
  push("draft_act", en ? "Little Whale is writing the email draft." : "小鲸开始写开发信草稿。");

  // The buyer-facing email stays in English even when the workbench UI is in
  // Chinese, so its demo data must use the English presentation as well.
  const writerContext = localizeDemoValue(contextPack, "en");
  const output = runOutreachWriter({ context: writerContext, now, locale: options.locale });
  output.approval.runId = runId;
  output.approval.payload = { ...output.approval.payload, runId };
  push("critique", en ? "Checked the draft: no made-up promises, no made-up facts, and sources are included." : "检查了一遍：没有乱承诺，也没有编造，依据都写上了。");
  push("approval", en ? "The draft is ready. Little Whale is asking for your OK and will not send it." : "草稿写好了。小鲸把它交给你确认，不会自己发出去。");

  store.putArtifact(output.artifact);
  store.putApproval(output.approval);
  store.putTask({
    id: taskId,
    workspaceId,
    goalId: "goal_1",
    title: taskTitle,
    description: en
      ? "Little Whale wrote an email draft from the saved information and is waiting for your OK."
      : "小鲸按现有资料写了开发信草稿，等你确认。",
    status: "done",
    owner: "ai",
    capabilityId: "outreach_writer",
    parentObjectId: DEMO_CONTACT_ID,
    outputIds: [output.artifact.id],
    approvalId: output.approval.id,
    createdAt: now,
    updatedAt: now
  });
  store.putTask(output.followUpTask);

  const events = [
    makeEvent(workspaceId, "email_drafted", [output.artifact.id, DEMO_CONTACT_ID], {
      artifactId: output.artifact.id,
      title: output.artifact.title,
      summary: en ? "Little Whale wrote an email draft." : "小鲸写好了一封开发信草稿。",
      citations: output.artifact.citations
    }, now, "ai", 3, output.artifact.citations),
    makeEvent(workspaceId, "approval_requested", [output.approval.id, output.artifact.id], {
      approvalId: output.approval.id,
      actionType: output.approval.actionType,
      riskLevel: output.approval.riskLevel,
      summary: output.approval.summary
    }, now, "ai", 4, output.approval.evidenceIds),
    makeEvent(workspaceId, "brain_completed", [taskId, DEMO_CONTACT_ID], {
      runId,
      state: "waiting_approval",
      summary: en ? "Little Whale asked for your OK. Nothing was sent." : "小鲸把草稿交给你确认了，没有自己发出去。"
    }, now, "ai", 2)
  ];
  events.forEach((event) => store.putEvent(event));

  const run: BrainRun = {
    id: runId,
    workspaceId,
    taskId,
    capabilityId: "outreach_writer",
    state: "waiting_approval",
    contextPackId: contextPack.id,
    model: "deterministic-demo",
    mode: "deterministic_demo",
    plan: en
      ? [
          "Use only the saved information",
          "Write an email draft",
          "Ask for your OK; never send it yourself",
          "Check for a reply after 4 days"
        ]
      : [
          "只看已经保存的资料",
          "写一封开发信草稿",
          "交给你确认，不自己发出去",
          "4 天后再看看有没有回信"
        ],
    options: [],
    toolCalls: [{ name: "outreach_writer", mode: "deterministic", result: "artifact+approval+task" }],
    artifacts: [output.artifact.id],
    critique: en
      ? "Checked: sources are included; no made-up certificates or cases; no price or delivery promise; guesses and unknowns are still marked."
      : "检查通过：有依据，没有编造证书或案例，没有承诺价格或交货时间，猜测和未知都保留着。",
    approvalId: output.approval.id,
    trace,
    cost: { currency: "USD", usd: 0, mode: "deterministic-demo" },
    latencyMs: 0,
    startedAt: now,
    finishedAt: now
  };
  store.putBrainRun(run);

  return {
    run,
    contextPackId: contextPack.id,
    artifact: output.artifact,
    approval: output.approval,
    followUpTask: output.followUpTask,
    events,
    summary: output.summary,
    warnings: output.warnings
  };
}

export function decideApproval(
  store: WorkbenchStore,
  workspaceId: string,
  approvalId: string,
  decision: "approved" | "rejected",
  actorId = "user_demo",
  note = ""
): Approval {
  const approval = store.getApproval(workspaceId, approvalId);
  if (!approval) throw new Error(`Approval not found: ${approvalId}`);
  if (approval.status !== "pending") return approval;
  const en = approval.payload?.uiLocale === "en";

  const now = new Date().toISOString();
  const updated = store.updateApproval(workspaceId, approvalId, {
    status: decision,
    decisionBy: actorId,
    decisionNote: note,
    decidedAt: now
  });
  if (!updated) throw new Error(`Approval update failed: ${approvalId}`);

  const artifactId = updated.payload.artifactId as string | undefined;
  if (artifactId) {
    if (decision === "approved") {
      store.updateArtifact(workspaceId, artifactId, { status: "approved" });
    } else {
      store.updateArtifact(workspaceId, artifactId, { status: "rejected" });
    }
  }

  store.putEvent(
    makeEvent(
      workspaceId,
      "approval_decided",
      [approvalId, ...(artifactId ? [artifactId] : [])],
      {
        approvalId,
        decision,
        actionType: approval.actionType,
        decisionBy: actorId,
        note,
        summary:
          decision === "approved"
            ? en
              ? "You said yes. This is saved; nothing was sent."
              : "你同意了。这里已经记下，不会真的发出去。"
            : en
              ? "You said no. This draft will not be sent."
              : "你不同意。这份草稿不会发出去。",
        sprint0_note: en
          ? "This demo only records your choice; nothing is sent or paid."
          : "演示版只会记下你的决定，不会真的发送或付钱。"
      },
      now,
      "human",
      4,
      approval.evidenceIds
    )
  );

  const run = store.getBrainRun(workspaceId, approval.runId);
  if (run) {
    const runNow = new Date().toISOString();
    store.updateBrainRun(workspaceId, run.id, {
      state: decision === "approved" ? "execute" : "done",
      trace: [
        ...run.trace,
        {
          state: decision === "approved" ? "execute" : "done",
          at: runNow,
          note: decision === "approved"
            ? en ? "You said yes. This only records your choice; no email is sent." : "你同意了。这里只记下你的决定，不会真的发邮件。"
            : en ? "You said no. This draft will not be sent." : "你不同意。这份草稿不会发出去。"
        }
      ],
      finishedAt: runNow
    });
  }
  return updated;
}
