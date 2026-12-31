"use client";

import { useState } from "react";
import type { Messages } from "@/lib/i18n/dictionaries";
import { fmt } from "@/lib/i18n/template";
import { nextTheme, THEME_COOKIE, themes, type Theme } from "@/lib/theme/config";

type Props = {
  initialTheme: Theme;
  labels: Messages["theme"];
};

export function ThemeSwitcher({ initialTheme, labels }: Props) {
  const [current, setCurrent] = useState<Theme>(initialTheme);
  const [status, setStatus] = useState("");

  function cycle() {
    const next = nextTheme(current);
    document.documentElement.dataset.theme = next;
    document.cookie = `${THEME_COOKIE}=${next}; path=/; max-age=31536000; SameSite=Lax`;
    setCurrent(next);
    setStatus(fmt(labels.current, { theme: labels.names[next] }));
  }

  const nextLabel = labels.names[nextTheme(current)];
  const switchLabel = fmt(labels.switchTo, { theme: nextLabel });

  return (
    <>
      <button
        type="button"
        className="theme-switch"
        onClick={cycle}
        aria-label={switchLabel}
        title={`${labels.hint} · ${switchLabel}`}
        data-active-theme={current}
      >
        <span className="theme-dots" aria-hidden="true">
          {themes.map((theme) => (
            <span
              key={theme}
              className={`theme-dot theme-dot-${theme} ${theme === current ? "is-active" : ""}`}
            />
          ))}
        </span>
        <span className="theme-label" aria-hidden="true">
          {labels.names[current]}
        </span>
        <span className="theme-cycle" aria-hidden="true">
          ↻
        </span>
      </button>
      <span className="sr-only" role="status" aria-live="polite">
        {status}
      </span>
    </>
  );
}
