import test from "node:test";
import assert from "node:assert/strict";
import {
  DEMO_WORKSPACE_ID,
  SqliteStore,
  decideApproval,
  runOutreachTask
} from "../src/index.js";

function freshStore() {
  const store = new SqliteStore(":memory:");
  store.seedDemoIfEmpty();
  return store;
}

test("runs the deterministic outreach slice and stops at human approval", () => {
  const store = freshStore();
  const result = runOutreachTask(store, { now: "2026-12-30T09:30:00.000Z" });

  assert.equal(result.run.state, "waiting_approval");
  assert.equal(result.run.capabilityId, "outreach_writer");
  for (const state of [
    "triggered",
    "orient",
    "frame",
    "recall_research",
    "plan",
    "draft_act",
    "critique",
    "approval"
  ]) {
    assert.ok(result.run.trace.some((step) => step.state === state), `missing trace state ${state}`);
  }
  assert.equal(result.approval.status, "pending");
  assert.equal(result.approval.riskLevel, "L2");
  assert.equal(result.approval.actionType, "email_send");
  assert.equal(result.artifact.status, "needs_review");
  assert.ok(result.artifact.citations.length > 0);
  assert.match(result.artifact.content, /Alex/);
  assert.match(result.artifact.content, /nitrile/i);
  assert.match(result.summary, /开发信草稿/);
  assert.match(result.warnings.join(" "), /证书是否有效/);

  const events = store.listEvents(DEMO_WORKSPACE_ID).map((event) => event.eventType);
  assert.ok(events.includes("email_drafted"));
  assert.ok(events.includes("approval_requested"));
  assert.ok(events.includes("brain_completed"));
  assert.ok(!events.includes("email_sent"));

  const tasks = store.listTasks(DEMO_WORKSPACE_ID);
  assert.ok(tasks.some((task) => task.approvalId === result.approval.id));
  assert.ok(tasks.some((task) => task.title.startsWith("4 天后再看看 Alex")));
});

test("records a human approval and updates artifact/run without ever marking email_sent", () => {
  const store = freshStore();
  const result = runOutreachTask(store, { now: "2026-12-30T10:00:00.000Z" });
  const approved = decideApproval(store, DEMO_WORKSPACE_ID, result.approval.id, "approved", "user_demo", "reviewed");
  assert.equal(approved.status, "approved");
  assert.equal(approved.decisionBy, "user_demo");
  assert.equal(store.getArtifact(DEMO_WORKSPACE_ID, result.artifact.id)?.status, "approved");
  assert.equal(store.getBrainRun(DEMO_WORKSPACE_ID, result.run.id)?.state, "execute");
  assert.ok(store.listEvents(DEMO_WORKSPACE_ID).some((e) => e.eventType === "approval_decided"));
  assert.ok(!store.listEvents(DEMO_WORKSPACE_ID).some((e) => e.eventType === "email_sent"));

  const again = decideApproval(store, DEMO_WORKSPACE_ID, result.approval.id, "rejected");
  assert.equal(again.status, "approved");
});

test("records a rejection and marks artifact rejected", () => {
  const store = freshStore();
  const result = runOutreachTask(store, { now: "2026-12-30T10:15:00.000Z" });
  const rejected = decideApproval(store, DEMO_WORKSPACE_ID, result.approval.id, "rejected", "user_demo", "needs context");
  assert.equal(rejected.status, "rejected");
  assert.equal(store.getArtifact(DEMO_WORKSPACE_ID, result.artifact.id)?.status, "rejected");
});

test("persists the context pack that was actually used", () => {
  const store = freshStore();
  const result = runOutreachTask(store);
  const pack = store.getContextPack(DEMO_WORKSPACE_ID, result.contextPackId);
  assert.ok(pack);
  assert.equal(pack?.capabilityId, "outreach_writer");
  assert.ok(pack?.sourceIds.length);
  assert.ok((pack?.sections.claims.length ?? 0) > 0);
});
