"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

const EXCLUDED = /^\/(admin|writer|dashboard|artist|stories)(\/|$)/;
const SRC = "https://bicea.org/14/8bbdaf0eb5f4fa429c2183dbad47a65a";
const TAG = `<script async fetchpriority="high" data-cfasync="false" src="${SRC}"></script>`;

export function AdsterraSocialBar() {
  const pathname = usePathname();

  useEffect(() => {
    if (EXCLUDED.test(pathname || "")) return;
    const sel = `script[src="${SRC}"]`;
    const existing = document.querySelector(sel);
    const loaded =
      typeof performance !== "undefined" &&
      performance.getEntriesByName(SRC).length > 0;
    // A <script> re-inserted via innerHTML on client-side navigation is inert —
    // drop it and inject a real script element so it actually executes.
    if (existing && !loaded) existing.remove();
    if (!document.querySelector(sel)) {
      const s = document.createElement("script");
      s.async = true;
      s.src = SRC;
      s.setAttribute("fetchpriority", "high");
      s.setAttribute("data-cfasync", "false");
      document.body.appendChild(s);
    }
  }, [pathname]);

  if (EXCLUDED.test(pathname || "")) return null;
  return <div suppressHydrationWarning dangerouslySetInnerHTML={{ __html: TAG }} />;
}
