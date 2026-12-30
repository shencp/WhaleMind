import test from "node:test";
import assert from "node:assert/strict";
import {
  DEMO_CONTACT_ID,
  DEMO_ICP_ID,
  DEMO_OPPORTUNITY_ID,
  DEMO_ORG_ID,
  DEMO_PRODUCT_ID,
  DEMO_WORKSPACE_ID,
  SqliteStore,
  buildContextPack
} from "../src/index.js";

function freshStore() {
  const store = new SqliteStore(":memory:");
  assert.equal(store.seedDemoIfEmpty(), true);
  return store;
}

function sourceFromStore(s: SqliteStore) {
  const workspace = s.getWorkspace(DEMO_WORKSPACE_ID);
  if (!workspace) throw new Error("missing demo workspace");
  return {
    workspace,
    constitution: s.getConstitution(DEMO_WORKSPACE_ID),
    entities: s.listEntities(DEMO_WORKSPACE_ID),
    relations: s.listRelations(DEMO_WORKSPACE_ID),
    claims: s.listClaims(DEMO_WORKSPACE_ID),
    evidence: s.listEvidence(DEMO_WORKSPACE_ID),
    events: s.listEvents(DEMO_WORKSPACE_ID),
    cases: s.listCases(DEMO_WORKSPACE_ID),
    policies: s.listPolicies(DEMO_WORKSPACE_ID)
  };
}

test("seeds a complete demo container", () => {
  const store = freshStore();
  assert.equal(store.listWorkspaces().length, 1);
  assert.equal(store.listEntities(DEMO_WORKSPACE_ID).length, 7);
  assert.equal(store.listRelations(DEMO_WORKSPACE_ID).length, 6);
  assert.equal(store.listClaims(DEMO_WORKSPACE_ID).length, 6);
  assert.equal(store.listEvidence(DEMO_WORKSPACE_ID).length, 4);
  assert.equal(store.listPolicies(DEMO_WORKSPACE_ID).length, 3);
  assert.equal(store.listCases(DEMO_WORKSPACE_ID).length, 1);
  assert.equal(store.listArtifacts(DEMO_WORKSPACE_ID).length, 2);
  assert.equal(store.getConstitution(DEMO_WORKSPACE_ID)?.riskTolerance, "medium");
});

test("does not reseed a non-empty store", () => {
  const store = freshStore();
  assert.equal(store.seedDemoIfEmpty(), false);
  assert.equal(store.listWorkspaces().length, 1);
});

test("builds a focus-scoped context with facts, unknowns, evidence, policies and cases", () => {
  const store = freshStore();
  const pack = buildContextPack({
    taskId: "task_test",
    goal: "test context",
    capabilityId: "outreach_writer",
    focusEntityIds: [DEMO_ORG_ID, DEMO_CONTACT_ID, DEMO_PRODUCT_ID, DEMO_ICP_ID, DEMO_OPPORTUNITY_ID],
    source: sourceFromStore(store),
    now: "2026-12-30T09:00:00.000Z"
  });
  assert.equal(pack.workspaceId, DEMO_WORKSPACE_ID);
  assert.ok(pack.sections.entities.length >= 5);
  assert.ok(pack.sections.evidence.map((e) => (e as { id: string }).id).includes("ev_website"));
  assert.equal(pack.sections.cases.length, 1);
  assert.equal(pack.sections.policies.length, 3);
  assert.match(pack.known.join(" "), /服务客户/);
  assert.match(pack.unknown.join(" "), /当前供应商/);
  assert.match(pack.unknown.join(" "), /假设/);
  assert.deepEqual(pack.conflicts, []);
  assert.ok(pack.tokenEstimate > 0);
});

test("does not treat unknowns or assumptions as facts", () => {
  const store = freshStore();
  const pack = buildContextPack({
    taskId: "task_test_2",
    goal: "test claims",
    capabilityId: "outreach_writer",
    focusEntityIds: [DEMO_ORG_ID],
    source: sourceFromStore(store),
    now: "2026-12-30T09:00:00.000Z"
  });
  const known = pack.known.join("\n");
  assert.ok(!known.includes("当前供应商"));
  assert.ok(!known.includes("正在评估第二供应商"));
  assert.match(pack.unknown.join("\n"), /正在评估第二供应商/);
});
