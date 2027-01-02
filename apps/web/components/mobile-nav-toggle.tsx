"use client";

import { useEffect, useState } from "react";
import type { Messages } from "@/lib/i18n/dictionaries";

type Props = {
  labels: Pick<Messages["layout"], "openNav" | "closeNav">;
};

export function MobileNavToggle({ labels }: Props) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (!root.dataset.drawer) root.dataset.drawer = "closed";

    const sync = () => setOpen(root.dataset.drawer === "open");
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ["data-drawer"] });
    sync();

    const query = window.matchMedia("(max-width: 980px)");
    const handleResize = () => {
      if (!query.matches) root.dataset.drawer = "closed";
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") root.dataset.drawer = "closed";
    };
    const handleClick = (event: MouseEvent) => {
      const target = event.target;
      if (target instanceof Element && target.closest(".rail a")) {
        root.dataset.drawer = "closed";
      }
    };

    query.addEventListener("change", handleResize);
    document.addEventListener("keydown", handleKey);
    document.addEventListener("click", handleClick);
    return () => {
      observer.disconnect();
      query.removeEventListener("change", handleResize);
      document.removeEventListener("keydown", handleKey);
      document.removeEventListener("click", handleClick);
      root.dataset.drawer = "closed";
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  function toggle() {
    document.documentElement.dataset.drawer = open ? "closed" : "open";
  }

  const label = open ? labels.closeNav : labels.openNav;

  return (
    <button
      type="button"
      className="mobile-nav-toggle"
      onClick={toggle}
      aria-label={label}
      title={label}
      aria-expanded={open}
      aria-controls="main-nav"
    >
      <span className="mobile-nav-icon" aria-hidden="true">
        <span />
        <span />
        <span />
      </span>
    </button>
  );
}
