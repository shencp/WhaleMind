import { randomUUID } from "node:crypto";
import type {
  CaseRecord,
  Claim,
  Constitution,
  ContextPack,
  Entity,
  Event,
  Evidence,
  Policy,
  Relation,
  Workspace
} from "./ontology.js";

export interface ContextSource {
  workspace: Workspace;
  constitution?: Constitution;
  entities: Entity[];
  relations: Relation[];
  claims: Claim[];
  evidence: Evidence[];
  events: Event[];
  cases: CaseRecord[];
  policies: Policy[];
}

export interface BuildContextInput {
  taskId: string;
  goal: string;
  capabilityId: string;
  focusEntityIds: string[];
  source: ContextSource;
  now?: string;
  id?: string;
  /** Presentation language for generated summary/unknown text. */
  locale?: "zh" | "en";
}

function oneLine(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  return JSON.stringify(value);
}

/**
 * 组装一次 Brain 运行所需的 ContextPack。
 * 关键：上下文不是全量 dump，而是围绕当前 focus entities 做最小充分集合；
 * 所有事实/假设/未知都要显式保留，来源在 evidenceIds 上可追溯。
 */
export function buildContextPack(input: BuildContextInput): ContextPack {
  const { source, focusEntityIds } = input;
  const en = input.locale === "en";
  const focus = new Set(focusEntityIds);
  const relatedIds = new Set<string>(focusEntityIds);

  for (const relation of source.relations) {
    if (focus.has(relation.fromId)) relatedIds.add(relation.toId);
    if (focus.has(relation.toId)) relatedIds.add(relation.fromId);
  }

  const entities = source.entities.filter(
    (entity) => relatedIds.has(entity.id) || entity.type === "icp" || entity.type === "product"
  );
  const entityIds = new Set(entities.map((entity) => entity.id));

  const claims = source.claims.filter((claim) => entityIds.has(claim.entityId));
  const evidenceIds = new Set<string>();
  for (const entity of entities) {
    for (const id of entity.evidenceIds) evidenceIds.add(id);
  }
  for (const claim of claims) {
    for (const id of claim.evidenceIds) evidenceIds.add(id);
  }
  const evidence = source.evidence.filter((item) => evidenceIds.has(item.id));
  const relations = source.relations.filter(
    (relation) => entityIds.has(relation.fromId) || entityIds.has(relation.toId)
  );
  const events = source.events.slice(-20);
  const separator = en ? ": " : "：";
  const unknown = claims
    .filter((claim) => claim.status === "unknown")
    .map((claim) => `${claim.predicate}${separator}${oneLine(claim.value) || (en ? "To confirm" : "待确认")}`);
  const assumptions = claims
    .filter((claim) => claim.status === "assumption")
    .map((claim) =>
      en
        ? `${claim.predicate}${separator}${oneLine(claim.value)} (${claim.confidence})`
        : `${claim.predicate}：${oneLine(claim.value)}（${claim.confidence}）`
    );
  const known = claims
    .filter((claim) => claim.status === "fact")
    .map((claim) => `${claim.predicate}${separator}${oneLine(claim.value)}`);
  const conflicts = claims
    .filter((claim) => claim.status === "disputed")
    .map((claim) => `${claim.predicate}${separator}${oneLine(claim.value)}`);

  const pack: ContextPack = {
    id: input.id ?? randomUUID(),
    workspaceId: source.workspace.id,
    taskId: input.taskId,
    goal: input.goal,
    capabilityId: input.capabilityId,
    focusEntityIds: [...focusEntityIds],
    sections: {
      constitution: source.constitution,
      entities,
      relations,
      claims,
      evidence,
      events,
      cases: source.cases,
      policies: source.policies.filter((policy) => policy.active)
    },
    known,
    unknown: [...unknown, ...assumptions.map((item) => `${en ? "[Assumption]" : "[假设]"} ${item}`)],
    conflicts,
    summary: en
      ? `Little Whale looked at ${focusEntityIds.length} item(s), with ${entities.length} related item(s), ${claims.length} fact(s) or guess(es), ${evidence.length} source(s), and ${source.cases.length} case(s).`
      : `小鲸看了 ${focusEntityIds.length} 条资料，找到 ${entities.length} 条相关信息、${claims.length} 条已知或猜测、${evidence.length} 份依据和 ${source.cases.length} 个案例。`,
    sourceIds: [...new Set([...evidenceIds, ...entityIds, ...claims.map((claim) => claim.id)])],
    model: "n/a",
    promptVersion: "context-v0.1",
    tokenEstimate: 0,
    createdAt: input.now ?? new Date().toISOString()
  };

  return { ...pack, tokenEstimate: Math.ceil(JSON.stringify(pack).length / 4) };
}

/**
 * 将 ContextPack 序列化为模型可读的 prompt 片段。
 * 仅用于需要 LLM 的 Sprint 后续；当前 deterministic capability 也可用它做 trace/调试。
 */
export function renderContextPackForPrompt(pack: ContextPack): string {
  const sections = pack.sections;
  const lines: string[] = [];
  lines.push("## IDENTITY / CONSTITUTION");
  lines.push(JSON.stringify(sections.constitution ?? {}, null, 2));
  lines.push("## GOAL");
  lines.push(pack.goal || "(not specified)");
  lines.push("## OBJECTS");
  lines.push(
    sections.entities
      .map((entity) => `- [${(entity as { type?: string }).type}] ${(entity as { name?: string }).name} — ${(entity as { summary?: string }).summary}`)
      .join("\n") || "(none)"
  );
  lines.push("## CLAIMS");
  lines.push(
    sections.claims
      .map((claim) => `- ${(claim as Claim).status}: ${(claim as Claim).predicate} = ${oneLine((claim as Claim).value)}`)
      .join("\n") || "(none)"
  );
  lines.push("## KNOWN");
  lines.push(pack.known.join("\n") || "(none)");
  lines.push("## UNKNOWN / ASSUMPTIONS");
  lines.push(pack.unknown.join("\n") || "(none)");
  lines.push("## CONFLICTS");
  lines.push(pack.conflicts.join("\n") || "(none)");
  lines.push("## EVIDENCE");
  lines.push(
    sections.evidence
      .map((item) => {
        const e = item as Evidence;
        return `- [${e.id}] ${e.title || e.sourceType}: ${e.excerpt}`;
      })
      .join("\n") || "(none)"
  );
  lines.push("## POLICIES");
  lines.push(
    sections.policies
      .map((item) => `- [${(item as Policy).type}] ${(item as Policy).rule}`)
      .join("\n") || "(none)"
  );
  lines.push("## SIMILAR CASES");
  lines.push(
    sections.cases
      .map((item) => {
        const c = item as CaseRecord;
        return `- ${c.title}: ${c.situation} / 选择: ${c.chosenOption} / 代价: ${c.costs.join("; ")} / 结果: ${c.outcome} / 教训: ${c.lesson}`;
      })
      .join("\n") || "(none)"
  );
  return lines.join("\n\n");
}
