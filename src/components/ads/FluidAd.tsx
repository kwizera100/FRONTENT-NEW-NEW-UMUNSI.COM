"use client";

import { useEffect, useState } from "react";
import { isSubscribed } from "@/lib/subscription";

declare global {
  interface Window {
    adsbygoogle: unknown[];
  }
}

const AD_CLIENT = "ca-pub-3584259871242471";

interface FluidAdProps {
  slot: string;
  inArticle?: boolean;
  className?: string;
}

// Fluid / in-article AdSense unit — Google fills a native-style creative.
export function FluidAd({ slot, inArticle = false, className = "" }: FluidAdProps) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    try {
      if (typeof window === "undefined") return;
      if (isSubscribed()) {
        setHidden(true);
        return;
      }
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // AdSense script not loaded yet — the push is queued by the array anyway
    }
  }, []);

  if (hidden) return null;

  return (
    <div className={className}>
      <ins
        className="adsbygoogle"
        style={inArticle ? { display: "block", textAlign: "center" } : { display: "block" }}
        data-ad-format="fluid"
        {...(inArticle
          ? { "data-ad-layout": "in-article" }
          : { "data-ad-layout-key": "-6t+ed+2i-1n-4w" })}
        data-ad-client={AD_CLIENT}
        data-ad-slot={slot}
      />
    </div>
  );
}
