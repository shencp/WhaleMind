import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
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
import { createDemoSeed, type DemoSeed } from "./seed.js";
import type { EntityFilter, WorkbenchStore } from "./store.js";
import type { MediaJobRecord, ModelRunRecord, UsageLedgerEntry } from "./ai/types.js";

type TableName =
  | "workspaces"
  | "constitutions"
  | "goals"
  | "entities"
  | "relations"
  | "claims"
  | "evidence"
  | "events"
  | "tasks"
  | "artifacts"
  | "policies"
  | "context_packs"
  | "brain_runs"
  | "approvals"
  | "memories"
  | "cases"
  | "model_runs"
  | "usage_ledger"
  | "media_jobs";

const TABLES: TableName[] = [
  "workspaces",
  "constitutions",
  "goals",
  "entities",
  "relations",
  "claims",
  "evidence",
  "events",
  "tasks",
  "artifacts",
  "policies",
  "context_packs",
  "brain_runs",
  "approvals",
  "memories",
  "cases",
  "model_runs",
  "usage_ledger",
  "media_jobs"
];

/**
 * Sprint 0 本地开发 adapter：Node 内置 node:sqlite。
 * 生产目标 adapter：Supabase/Postgres + RLS（接口保持一致）。当前不假装有 Postgres RLS；
 * 所有查询都强制 workspace_id 过滤，并通过测试验证 tenant isolation。
 */
export class SqliteStore implements WorkbenchStore {
  private readonly db: DatabaseSync;
  public readonly path: string;

  constructor(dbPath: string) {
    this.path = dbPath;
    if (dbPath !== ":memory:") {
      mkdirSync(dirname(dbPath), { recursive: true });
    }
    this.db = new DatabaseSync(dbPath);
    this.migrate();
  }

  private migrate(): void {
    this.db.exec("PRAGMA foreign_keys = ON;");
    for (const table of TABLES) {
      this.db.exec(`CREATE TABLE IF NOT EXISTS ${table} (
        id TEXT PRIMARY KEY,
        workspace_id TEXT NOT NULL,
        data TEXT NOT NULL
      );`);
      this.db.exec(`CREATE INDEX IF NOT EXISTS idx_${table}_workspace ON ${table}(workspace_id);`);
    }
  }

  private put(table: TableName, record: { id?: string; workspaceId?: string }): void {
    const workspaceId = record.workspaceId ?? record.id;
    const id = record.id ?? workspaceId;
    if (!id || !workspaceId) throw new Error(`Cannot persist ${table} without id/workspaceId`);
    this.db
      .prepare(`INSERT INTO ${table} (id, workspace_id, data) VALUES (?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET workspace_id = excluded.workspace_id, data = excluded.data`)
      .run(id, workspaceId, JSON.stringify(record));
  }

  private getOne<T>(table: TableName, workspaceId: string, id: string): T | undefined {
    const row = this.db
      .prepare(`SELECT data FROM ${table} WHERE workspace_id = ? AND id = ?`)
      .get(workspaceId, id) as { data?: string } | undefined;
    return row?.data ? (JSON.parse(row.data) as T) : undefined;
  }

  private list<T>(table: TableName, workspaceId: string): T[] {
    const rows = this.db
      .prepare(`SELECT data FROM ${table} WHERE workspace_id = ? ORDER BY rowid ASC`)
      .all(workspaceId) as Array<{ data: string }>;
    return rows.map((row) => JSON.parse(row.data) as T);
  }

  seedDemoIfEmpty(): boolean {
    const count = this.db.prepare("SELECT COUNT(*) AS n FROM workspaces").get() as { n: number };
    if (Number(count.n) > 0) return false;
    this.putDemoSeed(createDemoSeed());
    return true;
  }

  putDemoSeed(seed: DemoSeed): void {
    this.putWorkspace(seed.workspace);
    this.putConstitution(seed.constitution);
    seed.goals.forEach((goal) => this.putGoal(goal));
    seed.evidence.forEach((evidence) => this.putEvidence(evidence));
    seed.entities.forEach((entity) => this.putEntity(entity));
    seed.relations.forEach((relation) => this.putRelation(relation));
    seed.claims.forEach((claim) => this.putClaim(claim));
    seed.events.forEach((event) => this.putEvent(event));
    seed.tasks.forEach((task) => this.putTask(task));
    seed.artifacts.forEach((artifact) => this.putArtifact(artifact));
    seed.policies.forEach((policy) => this.putPolicy(policy));
    seed.memories.forEach((memory) => this.putMemory(memory));
    seed.cases.forEach((caseRecord) => this.putCase(caseRecord));
  }

  listWorkspaces(): Workspace[] {
    const rows = this.db.prepare("SELECT data FROM workspaces ORDER BY rowid ASC").all() as Array<{ data: string }>;
    return rows.map((row) => JSON.parse(row.data) as Workspace);
  }

  getWorkspace(workspaceId: string): Workspace | undefined {
    const row = this.db.prepare("SELECT data FROM workspaces WHERE id = ?").get(workspaceId) as
      | { data?: string }
      | undefined;
    return row?.data ? (JSON.parse(row.data) as Workspace) : undefined;
  }

  putWorkspace(workspace: Workspace): void {
    this.put("workspaces", workspace);
  }

  getConstitution(workspaceId: string): Constitution | undefined {
    return this.getOne<Constitution>("constitutions", workspaceId, workspaceId);
  }

  putConstitution(constitution: Constitution): void {
    this.put("constitutions", { ...constitution, id: constitution.workspaceId });
  }

  listGoals(workspaceId: string): Goal[] {
    return this.list<Goal>("goals", workspaceId);
  }

  putGoal(goal: Goal): void {
    this.put("goals", goal);
  }

  listEntities(workspaceId: string, filter?: EntityFilter): Entity[] {
    let entities = this.list<Entity>("entities", workspaceId);
    if (filter?.type) entities = entities.filter((entity) => entity.type === filter.type);
    if (filter?.focusIds?.length) {
      const focus = new Set(filter.focusIds);
      entities = entities.filter((entity) => focus.has(entity.id));
    }
    return entities;
  }

  getEntity(workspaceId: string, entityId: string): Entity | undefined {
    return this.getOne<Entity>("entities", workspaceId, entityId);
  }

  putEntity(entity: Entity): void {
    this.put("entities", entity);
  }

  listRelations(workspaceId: string): Relation[] {
    return this.list<Relation>("relations", workspaceId);
  }

  putRelation(relation: Relation): void {
    this.put("relations", relation);
  }

  listClaims(workspaceId: string): Claim[] {
    return this.list<Claim>("claims", workspaceId);
  }

  putClaim(claim: Claim): void {
    this.put("claims", claim);
  }

  listEvidence(workspaceId: string): Evidence[] {
    return this.list<Evidence>("evidence", workspaceId);
  }

  putEvidence(evidence: Evidence): void {
    this.put("evidence", evidence);
  }

  listEvents(workspaceId: string, limit?: number): Event[] {
    const events = this.list<Event>("events", workspaceId);
    return limit ? events.slice(-limit) : events;
  }

  putEvent(event: Event): void {
    this.put("events", event);
  }

  listTasks(workspaceId: string): Task[] {
    return this.list<Task>("tasks", workspaceId);
  }

  putTask(task: Task): void {
    this.put("tasks", task);
  }

  updateTask(workspaceId: string, taskId: string, patch: Partial<Task>): Task | undefined {
    const existing = this.getOne<Task>("tasks", workspaceId, taskId);
    if (!existing) return undefined;
    const updated = { ...existing, ...patch, id: existing.id, workspaceId: existing.workspaceId, updatedAt: new Date().toISOString() };
    this.put("tasks", updated);
    return updated;
  }

  listArtifacts(workspaceId: string): Artifact[] {
    return this.list<Artifact>("artifacts", workspaceId);
  }

  getArtifact(workspaceId: string, artifactId: string): Artifact | undefined {
    return this.getOne<Artifact>("artifacts", workspaceId, artifactId);
  }

  putArtifact(artifact: Artifact): void {
    this.put("artifacts", artifact);
  }

  updateArtifact(workspaceId: string, artifactId: string, patch: Partial<Artifact>): Artifact | undefined {
    const existing = this.getArtifact(workspaceId, artifactId);
    if (!existing) return undefined;
    const updated = { ...existing, ...patch, id: existing.id, workspaceId: existing.workspaceId, updatedAt: new Date().toISOString() };
    this.put("artifacts", updated);
    return updated;
  }

  listPolicies(workspaceId: string): Policy[] {
    return this.list<Policy>("policies", workspaceId);
  }

  putPolicy(policy: Policy): void {
    this.put("policies", policy);
  }

  putContextPack(pack: ContextPack): void {
    this.put("context_packs", pack);
  }

  getContextPack(workspaceId: string, packId: string): ContextPack | undefined {
    return this.getOne<ContextPack>("context_packs", workspaceId, packId);
  }

  putBrainRun(run: BrainRun): void {
    this.put("brain_runs", run);
  }

  updateBrainRun(workspaceId: string, runId: string, patch: Partial<BrainRun>): BrainRun | undefined {
    const existing = this.getBrainRun(workspaceId, runId);
    if (!existing) return undefined;
    const updated = { ...existing, ...patch, id: existing.id, workspaceId: existing.workspaceId };
    this.put("brain_runs", updated);
    return updated;
  }

  getBrainRun(workspaceId: string, runId: string): BrainRun | undefined {
    return this.getOne<BrainRun>("brain_runs", workspaceId, runId);
  }

  listBrainRuns(workspaceId: string): BrainRun[] {
    return this.list<BrainRun>("brain_runs", workspaceId);
  }

  putApproval(approval: Approval): void {
    this.put("approvals", approval);
  }

  updateApproval(workspaceId: string, approvalId: string, patch: Partial<Approval>): Approval | undefined {
    const existing = this.getApproval(workspaceId, approvalId);
    if (!existing) return undefined;
    const updated = { ...existing, ...patch, id: existing.id, workspaceId: existing.workspaceId };
    this.put("approvals", updated);
    return updated;
  }

  getApproval(workspaceId: string, approvalId: string): Approval | undefined {
    return this.getOne<Approval>("approvals", workspaceId, approvalId);
  }

  listApprovals(workspaceId: string): Approval[] {
    return this.list<Approval>("approvals", workspaceId);
  }

  listMemories(workspaceId: string): Memory[] {
    return this.list<Memory>("memories", workspaceId);
  }

  putMemory(memory: Memory): void {
    this.put("memories", memory);
  }

  listCases(workspaceId: string): CaseRecord[] {
    return this.list<CaseRecord>("cases", workspaceId);
  }

  getCase(workspaceId: string, caseId: string): CaseRecord | undefined {
    return this.getOne<CaseRecord>("cases", workspaceId, caseId);
  }

  putCase(caseRecord: CaseRecord): void {
    this.put("cases", caseRecord);
  }

  listModelRuns(workspaceId: string): ModelRunRecord[] {
    return this.list<ModelRunRecord>("model_runs", workspaceId);
  }

  putModelRun(run: ModelRunRecord): void {
    this.put("model_runs", run);
  }

  listUsageLedger(workspaceId: string): UsageLedgerEntry[] {
    return this.list<UsageLedgerEntry>("usage_ledger", workspaceId);
  }

  putUsageLedger(entry: UsageLedgerEntry): void {
    this.put("usage_ledger", entry);
  }

  listMediaJobs(workspaceId: string): MediaJobRecord[] {
    return this.list<MediaJobRecord>("media_jobs", workspaceId);
  }

  putMediaJob(job: MediaJobRecord): void {
    this.put("media_jobs", job);
  }

  /**
   * 仅测试/调试用：返回所有 workspace 行数，便于验证隔离。
   */
  countRows(table: TableName, workspaceId?: string): number {
    const row = workspaceId
      ? (this.db.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE workspace_id = ?`).get(workspaceId) as { n: number })
      : (this.db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number });
    return Number(row.n);
  }

  close(): void {
    this.db.close();
  }
}

export function newId(): string {
  return randomUUID();
}
