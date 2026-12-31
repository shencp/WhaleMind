import Link from "next/link";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { getDictionaryForRequest } from "@/lib/i18n/server";
import type { Locale } from "@/lib/i18n/config";
import { getTheme } from "@/lib/theme/server";
import { getStore, WORKSPACE_ID } from "@/lib/workbench";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { locale, t } = await getDictionaryForRequest();
  const theme = await getTheme();
  const store = getStore(locale);
  const workspace = store.getWorkspace(WORKSPACE_ID);

  const nav = [
    { href: "/today", label: t.nav.today, glyph: "T" },
    { href: "/canvas", label: t.nav.canvas, glyph: "C" },
    { href: "/inbox", label: t.nav.inbox, glyph: "I" },
    { href: "/memory", label: t.nav.memory, glyph: "M" },
    { href: "/library", label: t.nav.library, glyph: "L" },
    { href: "/knowledge", label: t.nav.knowledge, glyph: "K" },
    { href: "/settings", label: t.nav.settings, glyph: "S" }
  ];

  const stageLabel = workspace
    ? t.labels.stages[workspace.stage as keyof typeof t.labels.stages] ?? workspace.stage
    : "exploring";
  const planLabel = workspace
    ? t.labels.plans[workspace.plan as keyof typeof t.labels.plans] ?? workspace.plan
    : "free";

  return (
    <>
      <div className="dopamine-decor" aria-hidden="true">
        <span className="blob blob-a" />
        <span className="blob blob-b" />
        <span className="blob blob-c" />
      </div>
      <div className="app-shell">
        <aside className="rail">
          <Link className="brand" href="/today" aria-label={t.brand.homeAria}>
            <span className="brand-mark">{t.brand.mark}</span>
            <span>
              <span className="brand-name">{t.brand.name}</span>
              <span className="brand-sub">{t.brand.tagline}</span>
            </span>
          </Link>

          <div className="workspace-chip">
            <div className="eyebrow">{t.layout.companyContainer}</div>
            <strong>{workspace?.name ?? t.layout.defaultWorkspace}</strong>
            <small>
              {stageLabel} · {planLabel} · {t.layout.ownerDemo}
            </small>
          </div>

          <nav className="nav" aria-label={t.layout.navLabel}>
            <div className="nav-label">{t.layout.navSection}</div>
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
              <strong>{t.layout.brainStandBy}</strong>
            </div>
            <div style={{ marginTop: 7 }}>{t.layout.sprintAdapter}</div>
            <div>{t.layout.humanFirst}</div>
          </div>
        </aside>

        <main className="main">
          <div className="topbar">
            <div className="topbar-title">
              {t.layout.operatingContainer}
              <span className="crumb">/ {workspace?.name ?? t.layout.defaultWorkspace}</span>
            </div>
            <div className="topbar-actions">
              <Link className="cmd" href="/knowledge" title={t.layout.askBrainTitle}>
                <span>{t.layout.askBrainPlaceholder}</span>
                <kbd>⌘ K</kbd>
              </Link>
              <ThemeSwitcher initialTheme={theme} labels={t.theme} />
              <LanguageSwitcher
                locale={locale as Locale}
                labels={t.language}
                ariaLabel={t.layout.languageLabel}
              />
            </div>
          </div>
          {children}
        </main>
      </div>
    </>
  );
}
