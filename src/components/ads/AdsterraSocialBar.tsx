"use client";

import { usePathname } from "next/navigation";

const EXCLUDED = /^\/(admin|writer|dashboard|artist|stories)(\/|$)/;

export function AdsterraSocialBar() {
  const pathname = usePathname();
  if (EXCLUDED.test(pathname || "")) return null;
  return (
    <script
      {...{ fetchpriority: "high" }}
      async
      data-cfasync="false"
      src="https://bicea.org/14/8bbdaf0eb5f4fa429c2183dbad47a65a"
    />
  );
}
