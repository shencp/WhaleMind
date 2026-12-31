"use client";

import { useState } from "react";
import { locales, LOCALE_COOKIE, type Locale } from "@/lib/i18n/config";

type Props = {
  locale: Locale;
  labels: Record<Locale, string>;
  ariaLabel: string;
};

export function LanguageSwitcher({ locale, labels, ariaLabel }: Props) {
  const [pending, setPending] = useState<Locale | null>(null);

  function choose(next: Locale) {
    if (next === locale) return;
    setPending(next);
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; SameSite=Lax`;
    window.location.reload();
  }

  return (
    <div className="lang-switch" role="group" aria-label={ariaLabel}>
      {locales.map((code) => (
        <button
          key={code}
          type="button"
          className={`lang-btn ${code === locale ? "active" : ""}`}
          aria-pressed={code === locale}
          disabled={pending !== null}
          onClick={() => choose(code)}
        >
          {labels[code]}
        </button>
      ))}
    </div>
  );
}
