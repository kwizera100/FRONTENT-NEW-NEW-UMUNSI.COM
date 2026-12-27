"use client";

import { usePathname } from "next/navigation";

const EXCLUDED = /^\/(admin|writer|dashboard|artist|stories)(\/|$)/;
const TAG =
  '<script async fetchpriority="high" data-cfasync="false" src="https://bicea.org/14/5e33e80096b0f155e2c9370fe7ed66c8"></script>';

export function AdsterraSocialBar() {
  const pathname = usePathname();
  if (EXCLUDED.test(pathname || "")) return null;
  return <div suppressHydrationWarning dangerouslySetInnerHTML={{ __html: TAG }} />;
}
