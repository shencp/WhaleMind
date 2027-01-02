"use client";

import { useEffect, useState } from "react";
import type { Messages } from "@/lib/i18n/dictionaries";
import { NAV_COOKIE } from "@/lib/nav/config";

type Props = {
  initialCollapsed: boolean;
  labels: Pick<Messages["layout"], "collapseNav" | "expandNav" | "closeNav">;
};

export function RailToggle({ initialCollapsed, labels }: Props) {
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(max-width: 980px)");
    const update = () => setIsMobile(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  function handleClick() {
    const root = document.documentElement;
    if (isMobile) {
      root.dataset.drawer = "closed";
      return;
    }
    const next = !collapsed;
    setCollapsed(next);
    root.dataset.nav = next ? "collapsed" : "expanded";
    document.cookie = `${NAV_COOKIE}=${next ? "collapsed" : "expanded"}; path=/; max-age=31536000; SameSite=Lax`;
  }

  const label = isMobile ? labels.closeNav : collapsed ? labels.expandNav : labels.collapseNav;

  return (
    <button
      type="button"
      className="rail-toggle"
      onClick={handleClick}
      aria-label={label}
      title={label}
      aria-expanded={isMobile ? undefined : !collapsed}
    >
      <span className="rail-toggle-icon" aria-hidden="true">
        {isMobile ? "×" : collapsed ? "›" : "‹"}
      </span>
    </button>
  );
}
