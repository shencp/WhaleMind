import path from "node:path";
import { DEMO_WORKSPACE_ID, SqliteStore, localizeDemoValue } from "@/lib/core";
import type { Locale } from "@/lib/i18n/config";

declare global {
  // eslint-disable-next-line no-var
  var __jingmotoStore: SqliteStore | undefined;
}

/**
 * Sprint 0 的本地开发存储。
 * - 当前使用 Node 内置 SQLite（无需外部服务/密钥），便于立刻跑通 vertical slice。
 * - 生产目标：Supabase/Postgres + RLS，通过相同 WorkbenchStore 接口替换。
 */
export function getStore(locale?: Locale): SqliteStore {
  if (!globalThis.__jingmotoStore) {
    const dbPath =
      process.env.WORKBENCH_DB_PATH ??
      path.join(process.cwd(), "data", "workbench.sqlite");
    const store = new SqliteStore(dbPath);
    store.seedDemoIfEmpty();
    globalThis.__jingmotoStore = store;
  }
  const store = globalThis.__jingmotoStore;
  if (!locale) return store;
  // Demo seed data is synthetic. Present it in the selected language while
  // leaving all real user-entered content untouched (localizeDemoValue only
  // maps known seed strings and never calls a translating model).
  return new Proxy(store, {
    get(target, property) {
      const value = Reflect.get(target, property, target);
      if (typeof value !== "function") return value;
      return (...args: unknown[]) => localizeDemoValue(value.apply(target, args), locale);
    }
  });
}

export const WORKSPACE_ID = DEMO_WORKSPACE_ID;

export const DEMO_FOCUS_IDS = [
  "ent_org",
  "ent_contact",
  "ent_product",
  "ent_icp",
  "ent_opp"
];
