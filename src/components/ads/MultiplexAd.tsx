"use client";

import { useEffect, useState } from "react";
import { isSubscribed } from "@/lib/subscription";

declare global {
  interface Window {
    adsbygoogle: unknown[];
  }
}

const AD_CLIENT = "ca-pub-3584259871242471";

function showAdsense(adConfig?: string | null): boolean {
  if (!adConfig) return true;
  try {
    const parsed = JSON.parse(adConfig);
    return parsed?.showAdsense !== false;
  } catch {
    return true;
  }
}

interface MultiplexAdProps {
  adConfig?: string | null;
  isPremium?: boolean;
  className?: string;
}

// Multiplex (autorelaxed) AdSense unit — placed right after the article body.
export function MultiplexAd({ adConfig, isPremium, className = "" }: MultiplexAdProps) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    try {
      if (typeof window === "undefined") return;
      if (isPremium || isSubscribed() || !showAdsense(adConfig)) {
        setHidden(true);
        return;
      }
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // AdSense script not loaded yet — the push is queued by the array anyway
    }
  }, [adConfig, isPremium]);

  if (hidden || isPremium || !showAdsense(adConfig)) return null;

  return (
    <div className={className}>
      <ins
        className="adsbygoogle"
        style={{ display: "block" }}
        data-ad-format="autorelaxed"
        data-ad-client={AD_CLIENT}
        data-ad-slot="6666126757"
      />
    </div>
  );
}

