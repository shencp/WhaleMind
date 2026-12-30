import test from "node:test";
import assert from "node:assert/strict";
import { DEMO_WORKSPACE_ID, SqliteStore, createDemoSeed } from "../src/index.js";

test("never leaks entities across workspaces", () => {
  const store = new SqliteStore(":memory:");
  store.seedDemoIfEmpty();
  const seed = createDemoSeed();
  store.putWorkspace({
    ...seed.workspace,
    id: "ws_other",
    name: "Other Workspace",
    ownerId: "user_other",
    createdAt: seed.workspace.createdAt,
    updatedAt: seed.workspace.updatedAt
  });
  store.putEntity({
    ...seed.entities[0],
    id: "ent_other_product",
    workspaceId: "ws_other",
    name: "Other Product"
  });

  assert.deepEqual(store.listEntities("ws_other").map((entity) => entity.id), ["ent_other_product"]);
  assert.ok(!store.listEntities(DEMO_WORKSPACE_ID).some((entity) => entity.id === "ent_other_product"));
  assert.equal(store.getEntity("ws_other", "ent_product"), undefined);
  assert.equal(store.getEntity(DEMO_WORKSPACE_ID, "ent_other_product"), undefined);
  assert.equal(store.countRows("entities", "ws_other"), 1);
  assert.equal(store.countRows("entities", DEMO_WORKSPACE_ID), 7);
});
