import { randomUUID } from "node:crypto";
import { runOutreachWriter } from "./capabilities/outreach-writer.js";
import { buildContextPack, type ContextSource } from "./context.js";
import type { Approval, Artifact, BrainRun, BrainRunState, Event, Task } from "./ontology.js";
import { DEMO_CONTACT_ID, DEMO_ICP_ID, DEMO_OPPORTUNITY_ID, DEMO_ORG_ID, DEMO_PRODUCT_ID, DEMO_WORKSPACE_ID } from "./seed.js";
import type { WorkbenchStore } from "./store.js";

export interface RunOutreachOptions {
  workspaceId?: string;
  focusEntityIds?: string[];
  taskTitle?: string;
  now?: string;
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

function loadContextSource(store: WorkbenchStore, workspaceId: string): ContextSource {
  const workspace = store.getWorkspace(workspaceId);
  if (!workspace) throw new Error(`Workspace not found: ${workspaceId}`);
  return {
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
  const taskId = randomUUID();
  const runId = randomUUID();
  const focusEntityIds = options.focusEntityIds ?? [
    DEMO_ORG_ID,
    DEMO_CONTACT_ID,
    DEMO_PRODUCT_ID,
    DEMO_ICP_ID,
    DEMO_OPPORTUNITY_ID
  ];

  const source = loadContextSource(store, workspaceId);
  const taskTitle = options.taskTitle ?? "生成首封开发信草稿（Sprint 0 walking skeleton）";

  const contextPack = buildContextPack({
    id: randomUUID(),
    taskId,
    goal: "基于可追溯上下文，为当前联系人准备一封个性化开发信草稿；不承诺价格/交期，等待人工审批。",
    capabilityId: "outreach_writer",
    focusEntityIds,
    source,
    now
  });
  store.putContextPack(contextPack);

  const trace: BrainRun["trace"] = [];
  const push = (state: BrainRunState, note: string) => trace.push({ state, at: now, note });

  push("triggered", "手动触发");
  push("orient", `加载 workspace ${workspaceId} 的公司、对象、关系、证据、政策与记忆上下文`);
  push("frame", "明确目标与边界：只使用上下文证据，不虚构；不自动发送；未知项显式保留");
  push(
    "recall_research",
    `组装 ContextPack：${contextPack.sections.entities.length} 个对象 / ${contextPack.sections.claims.length} 条主张 / ${contextPack.sections.evidence.length} 条证据 / ${contextPack.sections.cases.length} 个案例`
  );
  push("plan", "生成一封开发信草稿 + 创建 L2 审批 + 创建 4 天跟进任务；不执行对外发送");
  push("draft_act", "调用 outreach_writer（Sprint 0 deterministic reference）");

  const output = runOutreachWriter({ context: contextPack, now });
  output.approval.runId = runId;
  output.approval.payload = { ...output.approval.payload, runId };
  push("critique", "检查通过：未承诺价格/交期；引用证据；未知项提示已保留；等待人工审批");
  push("approval", "创建 L2 审批：email_send；Sprint 0 审批只记录批准/拒绝，不实际发送");

  store.putArtifact(output.artifact);
  store.putApproval(output.approval);
  store.putTask({
    id: taskId,
    workspaceId,
    goalId: "goal_1",
    title: taskTitle,
    description: "由 Brain 生成的 Sprint 0 参考切片：客户研究/ICP 上下文 → 开发信草稿 → L2 审批。",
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
      summary: "Brain 生成开发信草稿（Sprint 0 deterministic reference）",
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
      summary: "Brain 已生成草稿并提交审批；外部发送未执行。"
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
    plan: [
      "只使用 ContextPack 中的证据/事实",
      "生成一封面向当前联系人的开发信草稿",
      "创建 L2 审批，不自动发送",
      "创建 4 天跟进任务"
    ],
    options: [],
    toolCalls: [{ name: "outreach_writer", mode: "deterministic", result: "artifact+approval+task" }],
    artifacts: [output.artifact.id],
    critique: "PASS: 证据引用完整；未发现虚假资质/客户案例；价格与交期未作承诺；未知/假设保留。",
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
        sprint0_note: "Sprint 0 records the approval decision only; no external send/payment occurs."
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
            ? "人工批准；Sprint 0 仅记录审批，不实际发送邮件。"
            : "人工拒绝；草稿标记 rejected。"
        }
      ],
      finishedAt: runNow
    });
  }
  return updated;
}
