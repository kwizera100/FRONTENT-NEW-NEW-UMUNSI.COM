'use client';

import { useEffect } from 'react';
import Script from 'next/script';

const APP_ROUTES = /^\/(admin|writer|dashboard|artist|account|subscribe|reset-password|api)(\/|$)/;

// Adsterra requests an ad once per document load, so Next.js client-side
// navigation leaves every page after the first without one. Giving public links
// a target makes next/link fall back to a normal same-tab page load.
function useFullPageNavigation() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href]');
      if (!link || link.target || link.hasAttribute('download')) return;
      if (link.origin !== location.origin || link.pathname === location.pathname) return;
      if (APP_ROUTES.test(location.pathname) || APP_ROUTES.test(link.pathname)) return;
      link.target = '_top';
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);
}

export function AdsterraSocialBar() {
  useFullPageNavigation();

  return (
    <Script
      id="social-bar"
      src="https://bicea.org/14/8bbdaf0eb5f4fa429c2183dbad47a65a"
      strategy="afterInteractive"
      data-cfasync="false"
    />
  );
}
