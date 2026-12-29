"use client";

import { usePathname } from "next/navigation";

const EXCLUDED = /^\/(admin|writer|dashboard|artist|stories)(\/|$)/;
const TAG =
  '<script async fetchpriority="high" data-cfasync="false" src="https://bicea.org/14/8bbdaf0eb5f4fa429c2183dbad47a65a"></script>';

export function AdsterraSocialBar() {
  const pathname = usePathname();
  if (EXCLUDED.test(pathname || "")) return null;
  return <div suppressHydrationWarning dangerouslySetInnerHTML={{ __html: TAG }} />;
}
