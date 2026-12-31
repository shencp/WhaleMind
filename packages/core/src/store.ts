import type {
  Approval,
  Artifact,
  BrainRun,
  CaseRecord,
  Claim,
  Constitution,
  ContextPack,
  Entity,
  EntityType,
  Event,
  Evidence,
  Goal,
  Memory,
  Policy,
  Relation,
  Task,
  Workspace
} from "./ontology.js";
import type { MediaJobRecord, ModelRunRecord, UsageLedgerEntry } from "./ai/types.js";

export type EntityFilter = {
  type?: EntityType;
  focusIds?: string[];
};

/**
 * 仓库/存储抽象。Sprint 0 提供 SQLite adapter；后续可替换为 Supabase/Postgres adapter。
 * 所有方法都要求显式 workspaceId，tenant isolation 在 adapter 层和数据库 RLS 中双重保证。
 */
export interface WorkbenchStore {
  listWorkspaces(): Workspace[];
  getWorkspace(workspaceId: string): Workspace | undefined;
  putWorkspace(workspace: Workspace): void;

  getConstitution(workspaceId: string): Constitution | undefined;
  putConstitution(constitution: Constitution): void;

  listGoals(workspaceId: string): Goal[];
  putGoal(goal: Goal): void;

  listEntities(workspaceId: string, filter?: EntityFilter): Entity[];
  getEntity(workspaceId: string, entityId: string): Entity | undefined;
  putEntity(entity: Entity): void;

  listRelations(workspaceId: string): Relation[];
  putRelation(relation: Relation): void;

  listClaims(workspaceId: string): Claim[];
  putClaim(claim: Claim): void;

  listEvidence(workspaceId: string): Evidence[];
  putEvidence(evidence: Evidence): void;

  listEvents(workspaceId: string, limit?: number): Event[];
  putEvent(event: Event): void;

  listTasks(workspaceId: string): Task[];
  putTask(task: Task): void;
  updateTask(workspaceId: string, taskId: string, patch: Partial<Task>): Task | undefined;

  listArtifacts(workspaceId: string): Artifact[];
  getArtifact(workspaceId: string, artifactId: string): Artifact | undefined;
  putArtifact(artifact: Artifact): void;
  updateArtifact(workspaceId: string, artifactId: string, patch: Partial<Artifact>): Artifact | undefined;

  listPolicies(workspaceId: string): Policy[];
  putPolicy(policy: Policy): void;

  putContextPack(pack: ContextPack): void;
  getContextPack(workspaceId: string, packId: string): ContextPack | undefined;

  putBrainRun(run: BrainRun): void;
  updateBrainRun(workspaceId: string, runId: string, patch: Partial<BrainRun>): BrainRun | undefined;
  getBrainRun(workspaceId: string, runId: string): BrainRun | undefined;
  listBrainRuns(workspaceId: string): BrainRun[];

  putApproval(approval: Approval): void;
  updateApproval(workspaceId: string, approvalId: string, patch: Partial<Approval>): Approval | undefined;
  getApproval(workspaceId: string, approvalId: string): Approval | undefined;
  listApprovals(workspaceId: string): Approval[];

  listMemories(workspaceId: string): Memory[];
  putMemory(memory: Memory): void;

  listCases(workspaceId: string): CaseRecord[];
  getCase(workspaceId: string, caseId: string): CaseRecord | undefined;
  putCase(caseRecord: CaseRecord): void;

  listModelRuns(workspaceId: string): ModelRunRecord[];
  putModelRun(run: ModelRunRecord): void;

  listUsageLedger(workspaceId: string): UsageLedgerEntry[];
  putUsageLedger(entry: UsageLedgerEntry): void;

  listMediaJobs(workspaceId: string): MediaJobRecord[];
  putMediaJob(job: MediaJobRecord): void;

  close?(): void;
}

/**
 * 每个 adapter 提供统一的 seed entry。
 */
export interface Seeder {
  seedIfEmpty(): boolean;
}
