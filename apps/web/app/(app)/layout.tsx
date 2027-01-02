import Link from "next/link";
import { LanguageSwitcher } from "@/components/language-switcher";
import { MobileNavToggle } from "@/components/mobile-nav-toggle";
import { NavLinks, type NavItem } from "@/components/nav-links";
import { NavScrim } from "@/components/nav-scrim";
import { RailToggle } from "@/components/rail-toggle";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { getDictionaryForRequest } from "@/lib/i18n/server";
import type { Locale } from "@/lib/i18n/config";
import { getNavMode } from "@/lib/nav/server";
import { getTheme } from "@/lib/theme/server";
import { getStore, WORKSPACE_ID } from "@/lib/workbench";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { locale, t } = await getDictionaryForRequest();
  const theme = await getTheme();
  const navMode = await getNavMode();
  const store = getStore(locale);
  const workspace = store.getWorkspace(WORKSPACE_ID);

  const nav: NavItem[] = [
    { href: "/today", label: t.nav.today, index: "01" },
    { href: "/canvas", label: t.nav.canvas, index: "02" },
    { href: "/inbox", label: t.nav.inbox, index: "03" },
    { href: "/memory", label: t.nav.memory, index: "04" },
    { href: "/library", label: t.nav.library, index: "05" },
    { href: "/knowledge", label: t.nav.knowledge, index: "06" },
    { href: "/settings", label: t.nav.settings, index: "07" }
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
          <div className="rail-head">
            <Link className="brand" href="/today" aria-label={t.brand.homeAria}>
              <span className="brand-mark">{t.brand.mark}</span>
              <span className="brand-copy">
                <span className="brand-name">{t.brand.name}</span>
                <span className="brand-sub">{t.brand.tagline}</span>
              </span>
            </Link>
            <RailToggle initialCollapsed={navMode === "collapsed"} labels={t.layout} />
          </div>

          <div className="workspace-chip">
            <div className="eyebrow">{t.layout.companyContainer}</div>
            <strong>{workspace?.name ?? t.layout.defaultWorkspace}</strong>
            <small>
              {stageLabel} · {planLabel} · {t.layout.ownerDemo}
            </small>
          </div>

          <NavLinks items={nav} sectionLabel={t.layout.navSection} ariaLabel={t.layout.navLabel} />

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
            <div className="topbar-lead">
              <MobileNavToggle labels={t.layout} />
              <div className="topbar-title">
                {t.layout.operatingContainer}
                <span className="crumb">/ {workspace?.name ?? t.layout.defaultWorkspace}</span>
              </div>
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
        <NavScrim label={t.layout.closeNav} />
      </div>
    </>
  );
}
