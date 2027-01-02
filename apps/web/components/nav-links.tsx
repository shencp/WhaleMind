"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type NavItem = {
  href: string;
  label: string;
  index: string;
};

type Props = {
  items: NavItem[];
  sectionLabel: string;
  ariaLabel: string;
};

export function NavLinks({ items, sectionLabel, ariaLabel }: Props) {
  const pathname = usePathname() ?? "";

  return (
    <nav className="nav" id="main-nav" aria-label={ariaLabel}>
      <div className="nav-label">{sectionLabel}</div>
      {items.map((item) => {
        const active =
          pathname === item.href ||
          (item.href !== "/today" && pathname.startsWith(`${item.href}/`));
        return (
          <Link
            key={item.href}
            href={item.href}
            className={active ? "is-active" : undefined}
            title={item.label}
            aria-label={item.label}
            aria-current={active ? "page" : undefined}
          >
            <span className="nav-glyph" aria-hidden="true">
              {item.index}
            </span>
            <span className="nav-text">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
