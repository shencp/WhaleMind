import test from "node:test";
import assert from "node:assert/strict";
import {
  DEMO_WORKSPACE_ID,
  SqliteStore,
  createDemoSeed,
  localizeDemoValue,
  runOutreachTask
} from "../src/index.js";

function freshStore() {
  const store = new SqliteStore(":memory:");
  store.seedDemoIfEmpty();
  return store;
}

test("English demo presentation leaves no Chinese behind", () => {
  const seed = localizeDemoValue(createDemoSeed(), "en");
  assert.ok(!/\p{Script=Han}/u.test(JSON.stringify(seed)));
  assert.deepEqual(
    seed.artifacts.map((artifact) => artifact.title),
    ["Brand guide v0.1 (demo)", "Ideal customer sheet (demo)"]
  );
});

test("Chinese demo presentation uses everyday words instead of AI and trade acronyms", () => {
  const seed = localizeDemoValue(createDemoSeed(), "zh");
  assert.deepEqual(
    seed.artifacts.map((artifact) => artifact.title),
    ["品牌说明书 v0.1（演示）", "理想客户一页纸（演示）"]
  );
  const visibleEntityText = seed.entities
    .map((entity) => `${entity.name}\n${entity.summary}\n${JSON.stringify(entity.attributes)}`)
    .join("\n");
  assert.doesNotMatch(visibleEntityText, /\b(ICP|MOQ|FOB|SME|OEM)\b/);
  assert.doesNotMatch(seed.artifacts.map((artifact) => artifact.content).join("\n"), /\b(ICP|MOQ|FOB|SME|OEM|Brand Guide)\b/);
});

test("English Brain runs stay English from context through approval", () => {
  const store = freshStore();
  const result = runOutreachTask(store, { locale: "en" });
  assert.match(result.artifact.title, /^Email draft for Alex Morgan/);
  assert.ok(!/\p{Script=Han}/u.test(result.artifact.content));
  assert.ok(!/\p{Script=Han}/u.test(result.approval.title + result.approval.summary));
  assert.ok(!/\p{Script=Han}/u.test(result.followUpTask.title + result.followUpTask.description));
  assert.ok(!/\p{Script=Han}/u.test(result.run.trace.map((step) => step.note).join(" ")));
  const pack = store.getContextPack(DEMO_WORKSPACE_ID, result.contextPackId);
  assert.ok(pack);
  assert.ok(!/\p{Script=Han}/u.test(JSON.stringify(pack)));
  assert.match(result.artifact.content, /Do not send without human review/);
  assert.match(result.approval.title, /^Please check:/);
});

test("Chinese Brain runs show plain wording after demo-name polishing", () => {
  const store = freshStore();
  const result = runOutreachTask(store, { locale: "zh" });
  const strings = [
    result.artifact.title,
    result.approval.title,
    result.approval.summary,
    result.followUpTask.title,
    result.followUpTask.description,
    result.summary,
    ...result.run.trace.map((step) => step.note),
    ...result.warnings
  ];
  const visible = localizeDemoValue(strings, "zh").join("\n");
  assert.doesNotMatch(visible, /ContextPack|Sprint|L2|审批|大脑|产物|轨迹|能力/);
  assert.match(localizeDemoValue(result.approval.title, "zh"), /Alex Morgan（演示）/);
  assert.ok(!/\p{Script=Han}/u.test(result.artifact.content));
});
