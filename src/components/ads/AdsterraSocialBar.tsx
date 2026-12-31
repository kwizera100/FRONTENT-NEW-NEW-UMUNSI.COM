'use client';

import Script from 'next/script';

export function AdsterraSocialBar() {
  return (
    <Script
      id="social-bar"
      src="https://bicea.org/14/8bbdaf0eb5f4fa429c2183dbad47a65a"
      strategy="afterInteractive"
      data-cfasync="false"
    />
  );
}
