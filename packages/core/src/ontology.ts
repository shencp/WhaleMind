import { z } from "zod";

/**
 * 鲸贸通 v0.1 领域契约（single source of truth）。
 * 说明：这是 Sprint 0 冻结的最小业务本体，既是 TypeScript 类型来源，也是 JSON Schema 导出源。
 * 所有业务对象都需要 workspaceId；所有事实/推断需要 claim/evidence 语义。
 */

export const Identifier = z.string().min(1);
export const IsoDateTime = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/, "Expected ISO datetime");
export const JsonObject = z.record(z.string(), z.unknown());
export const ConfidenceSchema = z.enum(["high", "medium", "low"]);
export const ApprovalLevelSchema = z.enum(["L0", "L1", "L2", "L3", "L4"]);

export const WorkspaceStageSchema = z.enum([
  "exploring",
  "selecting",
  "validating",
  "outreach",
  "quoting",
  "first_order",
  "repeat",
  "scaling"
]);

export const WorkspaceSchema = z.object({
  id: Identifier,
  ownerId: Identifier,
  name: z.string().min(1),
  stage: WorkspaceStageSchema,
  locale: z.string().default("zh-CN"),
  timezone: z.string().default("Asia/Shanghai"),
  plan: z.enum(["free", "paid"]).default("free"),
  status: z.enum(["active", "paused", "archived"]).default("active"),
  createdAt: IsoDateTime,
  updatedAt: IsoDateTime
}).passthrough();

export const ConstitutionSchema = z.object({
  workspaceId: Identifier,
  mission: z.string().default(""),
  values: z.array(z.string()).default([]),
  riskTolerance: z.enum(["low", "medium", "high"]).default("medium"),
  brandVoice: z.string().default(""),
  targetMarkets: z.array(z.string()).default([]),
  commitments: z.array(z.string()).default([]),
  redLines: z.array(z.string()).default([]),
  successMetrics: z.array(z.string()).default([]),
  preferredLanguage: z.string().default("zh-CN"),
  version: z.string().default("0.1.0"),
  updatedAt: IsoDateTime
}).passthrough();

export const GoalSchema = z.object({
  id: Identifier,
  workspaceId: Identifier,
  parentId: Identifier.nullable().optional(),
  title: z.string().min(1),
  type: z.enum(["company", "stage", "task", "experiment"]).default("task"),
  metric: z.string().optional(),
  target: z.string().optional(),
  deadline: z.string().optional(),
  status: z.enum(["draft", "active", "blocked", "done", "abandoned"]).default("draft"),
  priority: z.enum(["P0", "P1", "P2", "P3"]).default("P2"),
  createdAt: IsoDateTime,
  updatedAt: IsoDateTime
}).passthrough();

export const EntityTypeSchema = z.enum([
  "product",
  "supplier",
  "market",
  "icp",
  "organization",
  "contact",
  "opportunity",
  "quote",
  "sample",
  "order",
  "knowledge",
  "case",
  "decision",
  "relationship",
  "artifact"
]);

export const EntityStatusSchema = z.enum([
  "new",
  "draft",
  "researching",
  "researched",
  "qualified",
  "unqualified",
  "contacted",
  "replied",
  "quoted",
  "sampling",
  "ordered",
  "inactive",
  "archived"
]);

export const EntitySchema = z.object({
  id: Identifier,
  workspaceId: Identifier,
  type: EntityTypeSchema,
  name: z.string().min(1),
  summary: z.string().default(""),
  attributes: JsonObject.default({}),
  status: z.string().default("new"),
  confidence: ConfidenceSchema.default("medium"),
  evidenceIds: z.array(Identifier).default([]),
  tags: z.array(z.string()).default([]),
  createdAt: IsoDateTime,
  updatedAt: IsoDateTime,
  version: z.number().int().positive().default(1)
}).passthrough();

export const RelationSchema = z.object({
  id: Identifier,
  workspaceId: Identifier,
  fromId: Identifier,
  type: z.string().min(1),
  toId: Identifier,
  label: z.string().optional(),
  confidence: ConfidenceSchema.default("high"),
  evidenceIds: z.array(Identifier).default([]),
  attributes: JsonObject.default({}),
  createdAt: IsoDateTime
}).passthrough();

export const ClaimStatusSchema = z.enum(["fact", "assumption", "unknown", "disputed", "obsolete"]);
export const ClaimSchema = z.object({
  id: Identifier,
  workspaceId: Identifier,
  entityId: Identifier,
  predicate: z.string().min(1),
  value: z.unknown(),
  status: ClaimStatusSchema,
  confidence: ConfidenceSchema.default("medium"),
  evidenceIds: z.array(Identifier).default([]),
  validFrom: z.string().optional(),
  validUntil: z.string().optional(),
  createdBy: z.enum(["human", "ai", "system"]).default("system"),
  verifiedBy: Identifier.nullable().optional(),
  notes: z.string().optional(),
  createdAt: IsoDateTime
}).passthrough();

export const EvidenceSourceTypeSchema = z.enum([
  "website",
  "email",
  "chat",
  "pdf",
  "excel",
  "image",
  "customs_data",
  "platform",
  "internal_note",
  "interview",
  "case",
  "other"
]);

export const EvidenceSchema = z.object({
  id: Identifier,
  workspaceId: Identifier,
  sourceType: EvidenceSourceTypeSchema,
  title: z.string().default(""),
  sourceUrl: z.string().optional(),
  fileRef: z.string().optional(),
  excerpt: z.string().default(""),
  retrievedAt: IsoDateTime,
  validAt: z.string().optional(),
  confidence: ConfidenceSchema.default("medium"),
  freshness: z.enum(["fresh", "aging", "stale", "unknown"]).default("unknown"),
  privacy: z.enum(["public", "internal", "confidential", "personal"]).default("internal"),
  hash: z.string().optional(),
  createdBy: z.enum(["human", "ai", "system"]).default("system"),
  createdAt: IsoDateTime
}).passthrough();

export const EventTypeSchema = z.enum([
  "inquiry_received",
  "email_received",
  "email_drafted",
  "email_sent",
  "reply_received",
  "contact_verified",
  "research_completed",
  "icp_updated",
  "quote_requested",
  "quote_created",
  "price_objection",
  "sample_requested",
  "sample_sent",
  "order_placed",
  "payment_received",
  "lead_time_change",
  "quality_issue",
  "complaint",
  "supplier_change",
  "decision_maker_changed",
  "task_completed",
  "approval_requested",
  "approval_decided",
  "memory_written",
  "case_created",
  "weekly_review",
  "brain_started",
  "brain_completed",
  "artifact_created",
  "other"
]);

export const EventSchema = z.object({
  id: Identifier,
  workspaceId: Identifier,
  eventType: EventTypeSchema,
  actorId: z.string().default("system"),
  objectIds: z.array(Identifier).default([]),
  payload: JsonObject.default({}),
  occurredAt: IsoDateTime,
  source: z.string().default("workbench"),
  evidenceIds: z.array(Identifier).default([]),
  importance: z.number().int().min(0).max(5).default(2),
  status: z.enum(["recorded", "pending", "done", "failed"]).default("recorded"),
  createdAt: IsoDateTime
}).passthrough();

export const TaskSchema = z.object({
  id: Identifier,
  workspaceId: Identifier,
  goalId: Identifier.nullable().optional(),
  title: z.string().min(1),
  description: z.string().default(""),
  status: z.enum(["todo", "in_progress", "waiting", "blocked", "done", "cancelled"]).default("todo"),
  owner: z.enum(["user", "ai", "system"]).default("user"),
  dueAt: z.string().optional(),
  capabilityId: z.string().optional(),
  parentObjectId: Identifier.optional(),
  outputIds: z.array(Identifier).default([]),
  approvalId: Identifier.optional(),
  createdAt: IsoDateTime,
  updatedAt: IsoDateTime
}).passthrough();

export const ArtifactSchema = z.object({
  id: Identifier,
  workspaceId: Identifier,
  type: z.string().min(1),
  title: z.string().min(1),
  content: z.string().default(""),
  format: z.enum(["markdown", "text", "json", "html", "email"]).default("markdown"),
  version: z.number().int().positive().default(1),
  parentObjectType: z.string().optional(),
  parentObjectId: Identifier.optional(),
  sourceIds: z.array(Identifier).default([]),
  citations: z.array(Identifier).default([]),
  status: z.enum(["draft", "needs_review", "approved", "rejected", "archived"]).default("draft"),
  meta: JsonObject.default({}),
  createdAt: IsoDateTime,
  updatedAt: IsoDateTime
}).passthrough();

export const PolicySchema = z.object({
  id: Identifier,
  workspaceId: Identifier,
  scope: z.string().default("workspace"),
  rule: z.string().min(1),
  type: z.enum(["redline", "approval", "budget", "preference", "compliance"]).default("preference"),
  active: z.boolean().default(true),
  createdAt: IsoDateTime
}).passthrough();

export const ContextPackSchema = z.object({
  id: Identifier,
  workspaceId: Identifier,
  taskId: Identifier,
  goal: z.string().default(""),
  capabilityId: z.string().default(""),
  focusEntityIds: z.array(Identifier).default([]),
  sections: z.object({
    constitution: z.unknown().optional(),
    entities: z.array(z.unknown()).default([]),
    relations: z.array(z.unknown()).default([]),
    claims: z.array(z.unknown()).default([]),
    evidence: z.array(z.unknown()).default([]),
    events: z.array(z.unknown()).default([]),
    cases: z.array(z.unknown()).default([]),
    policies: z.array(z.unknown()).default([])
  }).passthrough(),
  known: z.array(z.string()).default([]),
  unknown: z.array(z.string()).default([]),
  conflicts: z.array(z.string()).default([]),
  summary: z.string().default(""),
  sourceIds: z.array(Identifier).default([]),
  tokenEstimate: z.number().int().nonnegative().default(0),
  model: z.string().default("n/a"),
  promptVersion: z.string().default("context-v0.1"),
  createdAt: IsoDateTime
}).passthrough();

export const BrainRunStateSchema = z.enum([
  "triggered",
  "orient",
  "frame",
  "recall_research",
  "plan",
  "draft_act",
  "critique",
  "approval",
  "waiting_approval",
  "execute",
  "observe",
  "reflect",
  "done",
  "failed"
]);

export const BrainRunSchema = z.object({
  id: Identifier,
  workspaceId: Identifier,
  taskId: Identifier,
  capabilityId: z.string().min(1),
  state: BrainRunStateSchema,
  contextPackId: Identifier,
  model: z.string().default("deterministic-demo"),
  mode: z.enum(["deterministic_demo", "llm"]).default("deterministic_demo"),
  plan: z.array(z.string()).default([]),
  options: z.array(z.unknown()).default([]),
  toolCalls: z.array(z.unknown()).default([]),
  artifacts: z.array(Identifier).default([]),
  critique: z.string().default(""),
  approvalId: Identifier.nullable().optional(),
  trace: z.array(z.object({
    state: BrainRunStateSchema,
    at: IsoDateTime,
    note: z.string().default("")
  })).default([]),
  cost: JsonObject.default({}),
  latencyMs: z.number().int().nonnegative().optional(),
  error: z.string().optional(),
  startedAt: IsoDateTime,
  finishedAt: IsoDateTime.optional()
}).passthrough();

export const ApprovalSchema = z.object({
  id: Identifier,
  workspaceId: Identifier,
  runId: Identifier,
  actionType: z.string().min(1),
  title: z.string().min(1),
  summary: z.string().default(""),
  riskLevel: ApprovalLevelSchema.default("L2"),
  reversibility: z.enum(["reversible", "partially_reversible", "irreversible"]).default("reversible"),
  payload: JsonObject.default({}),
  evidenceIds: z.array(Identifier).default([]),
  status: z.enum(["pending", "approved", "rejected", "cancelled", "expired"]).default("pending"),
  requestedBy: z.string().default("ai"),
  decisionBy: z.string().nullable().optional(),
  decisionNote: z.string().optional(),
  decidedAt: IsoDateTime.nullable().optional(),
  createdAt: IsoDateTime
}).passthrough();

export const MemorySchema = z.object({
  id: Identifier,
  workspaceId: Identifier,
  type: z.enum(["semantic", "episodic", "procedural", "relational", "meta", "working"]),
  title: z.string().default(""),
  content: z.string(),
  sourceIds: z.array(Identifier).default([]),
  confidence: ConfidenceSchema.default("medium"),
  validUntil: z.string().optional(),
  privacy: z.enum(["public", "internal", "confidential", "personal"]).default("internal"),
  userVisible: z.boolean().default(true),
  createdAt: IsoDateTime
}).passthrough();

export const DecisionOptionSchema = z.object({
  id: Identifier,
  label: z.string().min(1),
  description: z.string().default(""),
  costs: z.array(z.string()).default([]),
  risks: z.array(z.string()).default([]),
  recommended: z.boolean().default(false)
}).passthrough();

export const CaseSchema = z.object({
  id: Identifier,
  workspaceId: Identifier,
  title: z.string().min(1),
  situation: z.string().default(""),
  actors: z.array(z.string()).default([]),
  options: z.array(DecisionOptionSchema).default([]),
  chosenOption: z.string().default(""),
  constraints: z.array(z.string()).default([]),
  costs: z.array(z.string()).default([]),
  outcome: z.string().default(""),
  lesson: z.string().default(""),
  tags: z.array(z.string()).default([]),
  confidence: ConfidenceSchema.default("medium"),
  anonymized: z.boolean().default(true),
  createdAt: IsoDateTime
}).passthrough();

export type Workspace = z.infer<typeof WorkspaceSchema>;
export type Constitution = z.infer<typeof ConstitutionSchema>;
export type Goal = z.infer<typeof GoalSchema>;
export type Entity = z.infer<typeof EntitySchema>;
export type EntityType = z.infer<typeof EntityTypeSchema>;
export type Relation = z.infer<typeof RelationSchema>;
export type Claim = z.infer<typeof ClaimSchema>;
export type Evidence = z.infer<typeof EvidenceSchema>;
export type Event = z.infer<typeof EventSchema>;
export type Task = z.infer<typeof TaskSchema>;
export type Artifact = z.infer<typeof ArtifactSchema>;
export type Policy = z.infer<typeof PolicySchema>;
export type ContextPack = z.infer<typeof ContextPackSchema>;
export type BrainRun = z.infer<typeof BrainRunSchema>;
export type BrainRunState = z.infer<typeof BrainRunStateSchema>;
export type Approval = z.infer<typeof ApprovalSchema>;
export type Memory = z.infer<typeof MemorySchema>;
export type CaseRecord = z.infer<typeof CaseSchema>;
export type DecisionOption = z.infer<typeof DecisionOptionSchema>;

export const schemaRegistry = {
  Workspace: WorkspaceSchema,
  Constitution: ConstitutionSchema,
  Goal: GoalSchema,
  Entity: EntitySchema,
  Relation: RelationSchema,
  Claim: ClaimSchema,
  Evidence: EvidenceSchema,
  Event: EventSchema,
  Task: TaskSchema,
  Artifact: ArtifactSchema,
  Policy: PolicySchema,
  ContextPack: ContextPackSchema,
  BrainRun: BrainRunSchema,
  Approval: ApprovalSchema,
  Memory: MemorySchema,
  Case: CaseSchema
} as const;
