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

interface InFeedAdProps {
  adConfig?: string | null;
  isPremium?: boolean;
  className?: string;
}

// In-feed AdSense unit (fluid + layout-key) — placed under the article's
// featured image.
export function InFeedAd({ adConfig, isPremium, className = "" }: InFeedAdProps) {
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
        data-ad-format="fluid"
        data-ad-layout-key="-6t+ed+2i-1n-4w"
        data-ad-client={AD_CLIENT}
        data-ad-slot="3357794953"
      />
    </div>
  );
}

