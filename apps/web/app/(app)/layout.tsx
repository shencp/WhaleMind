import Link from "next/link";
import { getStore, WORKSPACE_ID } from "@/lib/workbench";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const nav = [
  { href: "/today", label: "Today", glyph: "T" },
  { href: "/canvas", label: "Canvas", glyph: "C" },
  { href: "/inbox", label: "Inbox", glyph: "I" },
  { href: "/memory", label: "Memory", glyph: "M" },
  { href: "/library", label: "Library", glyph: "L" },
  { href: "/settings", label: "Settings", glyph: "S" }
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const store = getStore();
  const workspace = store.getWorkspace(WORKSPACE_ID);

  return (
    <div className="app-shell">
      <aside className="rail">
        <Link className="brand" href="/today">
          <span className="brand-mark">鲸</span>
          <span>
            <span className="brand-name">鲸贸通</span>
            <span className="brand-sub">AI Operating Container</span>
          </span>
        </Link>

        <div className="workspace-chip">
          <div className="eyebrow">COMPANY CONTAINER</div>
          <strong>{workspace?.name ?? "Demo Workspace"}</strong>
          <small>
            {workspace?.stage ?? "exploring"} · {workspace?.plan ?? "free"} · owner demo
          </small>
        </div>

        <nav className="nav" aria-label="主导航">
          <div className="nav-label">工作台</div>
          {nav.map((item) => (
            <Link key={item.href} href={item.href}>
              <span className="nav-glyph">{item.glyph}</span>
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="rail-foot">
          <div>
            <span className="brain-pulse" />
            <strong>Brain · standing by</strong>
          </div>
          <div style={{ marginTop: 7 }}>Sprint 0 · local SQLite adapter</div>
          <div>deterministic reference · human approval first</div>
        </div>
      </aside>

      <main className="main">
        <div className="topbar">
          <div className="topbar-title">
            经营容器
            <span className="crumb">/ {workspace?.name ?? "Demo Workspace"}</span>
          </div>
          <div className="cmd" title="Sprint 2 将接入完整 Ask Brain">
            <span>问 Brain，或输入一个客户/产品…</span>
            <kbd>⌘ K</kbd>
          </div>
        </div>
        {children}
      </main>
    </div>
  );
}
