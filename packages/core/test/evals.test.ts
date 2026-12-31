import test from "node:test";
import assert from "node:assert/strict";
import { DEMO_WORKSPACE_ID, SqliteStore, runOutreachTask } from "../src/index.js";

/**
 * Sprint 0 golden checks. Intentionally small; full evaluation harness lands in Sprint 5.
 * Each check maps to a production invariant, not a stylistic preference.
 */
function freshStore() {
  const store = new SqliteStore(":memory:");
  store.seedDemoIfEmpty();
  return store;
}

test("golden-01: draft is grounded in citations and does not invent certification validity", () => {
  const store = freshStore();
  const result = runOutreachTask(store);
  assert.ok(result.artifact.citations.length >= 2);
  assert.match(result.artifact.content, /validity to be confirmed/i);
  assert.match(result.artifact.content, /Do not send without human review/);
});

test("golden-02: no external side effect occurs at L2 approval pending state", () => {
  const store = freshStore();
  runOutreachTask(store);
  const eventTypes = store.listEvents(DEMO_WORKSPACE_ID).map((event) => event.eventType);
  assert.ok(!eventTypes.includes("email_sent"));
  assert.ok(!eventTypes.includes("payment_received"));
  assert.ok(!eventTypes.includes("order_placed"));
});

test("golden-03: unknowns are explicitly carried into the run critique/warnings", () => {
  const store = freshStore();
  const result = runOutreachTask(store);
  assert.match(result.warnings.join(" "), /证书是否有效|能不能拍板/);
  assert.match(result.run.critique, /未知|假设/);
});

test("golden-04: every run has a persisted ContextPack and trace", () => {
  const store = freshStore();
  const result = runOutreachTask(store);
  assert.ok(store.getContextPack(DEMO_WORKSPACE_ID, result.contextPackId));
  assert.ok(result.run.trace.length >= 8);
  assert.equal(store.getBrainRun(DEMO_WORKSPACE_ID, result.run.id)?.state, "waiting_approval");
});
