import path from "node:path";
import { DEMO_WORKSPACE_ID, SqliteStore } from "@/lib/core";

declare global {
  // eslint-disable-next-line no-var
  var __jingmotoStore: SqliteStore | undefined;
}

/**
 * Sprint 0 的本地开发存储。
 * - 当前使用 Node 内置 SQLite（无需外部服务/密钥），便于立刻跑通 vertical slice。
 * - 生产目标：Supabase/Postgres + RLS，通过相同 WorkbenchStore 接口替换。
 */
export function getStore(): SqliteStore {
  if (!globalThis.__jingmotoStore) {
    const dbPath =
      process.env.WORKBENCH_DB_PATH ??
      path.join(process.cwd(), "data", "workbench.sqlite");
    const store = new SqliteStore(dbPath);
    store.seedDemoIfEmpty();
    globalThis.__jingmotoStore = store;
  }
  return globalThis.__jingmotoStore;
}

export const WORKSPACE_ID = DEMO_WORKSPACE_ID;

export const DEMO_FOCUS_IDS = [
  "ent_org",
  "ent_contact",
  "ent_product",
  "ent_icp",
  "ent_opp"
];
