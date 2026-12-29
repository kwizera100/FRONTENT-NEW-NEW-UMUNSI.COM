"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";

const EXCLUDED = /^\/(admin|writer|dashboard|artist|stories)(\/|$)/;

export function AdsterraSocialBar() {
  const pathname = usePathname();
  if (EXCLUDED.test(pathname || "")) return null;
  return (
    <Script
      id="social-bar"
      src="https://bicea.org/14/8bbdaf0eb5f4fa429c2183dbad47a65a"
      strategy="afterInteractive"
      data-cfasync="false"
    />
  );
}
