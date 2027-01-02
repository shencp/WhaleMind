"use client";

import { useEffect, useState } from "react";

export function NavScrim({ label }: { label: string }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setOpen(root.dataset.drawer === "open");
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ["data-drawer"] });
    sync();
    return () => observer.disconnect();
  }, []);

  return (
    <button
      type="button"
      className="nav-scrim"
      aria-label={label}
      tabIndex={open ? 0 : -1}
      onClick={() => {
        document.documentElement.dataset.drawer = "closed";
      }}
    />
  );
}
