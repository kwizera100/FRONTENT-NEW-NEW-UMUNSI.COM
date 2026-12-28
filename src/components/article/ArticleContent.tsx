"use client";

import { useEffect, useRef, useState } from "react";
import { formatArticleHtml, normalizeMediaUrl } from "@/lib/utils";
import { TipModal } from "./TipModal";
import { SubscribePrompt } from "./SubscribePrompt";
import { isSubscribed as isSubscribedUser } from "@/lib/subscription";

declare global {
  interface Window {
    adsbygoogle: unknown[];
  }
}

interface ArticleContentProps {
  html: string;
  isPremium?: boolean;
  adConfig?: string | null;
  postId?: string;
}

const AD_CLIENT = "ca-pub-3584259871242471";

// In-paragraph placements — one fresh ad unit per position, each with the
// markup matching its AdSense unit type (display auto / in-article fluid /
// in-feed fluid+key), the same pattern articlepaid renders.
const IN_CONTENT_ADS: Array<{ afterParagraph: number; markup: string }> = [
  {
    afterParagraph: 1,
    markup:
      '<ins class="adsbygoogle" style="display:block" data-ad-client="' + AD_CLIENT + '" data-ad-slot="8471209198" data-ad-format="auto" data-full-width-responsive="true"></ins>',
  },
  {
    afterParagraph: 3,
    markup:
      '<ins class="adsbygoogle" style="display:block" data-ad-client="' + AD_CLIENT + '" data-ad-slot="2266406268" data-ad-format="auto" data-full-width-responsive="true"></ins>',
  },
  {
    afterParagraph: 5,
    markup:
      '<ins class="adsbygoogle" style="display:block" data-ad-client="' + AD_CLIENT + '" data-ad-slot="9129684741" data-ad-format="auto" data-full-width-responsive="true"></ins>',
  },
  {
    afterParagraph: 7,
    markup:
      '<ins class="adsbygoogle" style="display:block; text-align:center;" data-ad-layout="in-article" data-ad-format="fluid" data-ad-client="' + AD_CLIENT + '" data-ad-slot="9377096751"></ins>',
  },
  {
    afterParagraph: 9,
    markup:
      '<ins class="adsbygoogle" style="display:block; text-align:center;" data-ad-layout="in-article" data-ad-format="fluid" data-ad-client="' + AD_CLIENT + '" data-ad-slot="4516807267"></ins>',
  },
  {
    afterParagraph: 11,
    markup:
      '<ins class="adsbygoogle" style="display:block" data-ad-format="fluid" data-ad-layout-key="-6t+ed+2i-1n-4w" data-ad-client="' + AD_CLIENT + '" data-ad-slot="4751456032"></ins>',
  },
  {
    afterParagraph: 13,
    markup:
      '<ins class="adsbygoogle" style="display:block; text-align:center;" data-ad-layout="in-article" data-ad-format="fluid" data-ad-client="' + AD_CLIENT + '" data-ad-slot="3553236074"></ins>',
  },
  {
    afterParagraph: 15,
    markup:
      '<ins class="adsbygoogle" style="display:block" data-ad-client="' + AD_CLIENT + '" data-ad-slot="3248470975" data-ad-format="auto" data-full-width-responsive="true"></ins>',
  },
  {
    afterParagraph: 17,
    markup:
      '<ins class="adsbygoogle" style="display:block" data-ad-format="fluid" data-ad-layout-key="-6t+ed+2i-1n-4w" data-ad-client="' + AD_CLIENT + '" data-ad-slot="8470520835"></ins>',
  },
  {
    afterParagraph: 19,
    markup:
      '<ins class="adsbygoogle" style="display:block; text-align:center;" data-ad-layout="in-article" data-ad-format="fluid" data-ad-client="' + AD_CLIENT + '" data-ad-slot="3218194158"></ins>',
  },
  {
    afterParagraph: 21,
    markup:
      '<ins class="adsbygoogle" style="display:block" data-ad-client="' + AD_CLIENT + '" data-ad-slot="9430735946" data-ad-format="auto" data-full-width-responsive="true"></ins>',
  },
  {
    afterParagraph: 23,
    markup:
      '<ins class="adsbygoogle" style="display:block; text-align:center;" data-ad-layout="in-article" data-ad-format="fluid" data-ad-client="' + AD_CLIENT + '" data-ad-slot="4369980953"></ins>',
  },
];

const END_AD_MARKUP =
  '<ins class="adsbygoogle" style="display:block" data-ad-client="' + AD_CLIENT + '" data-ad-slot="8471209198" data-ad-format="auto" data-full-width-responsive="true"></ins>';

// Inline push right after each ins — fires the ad request while the page
// is still parsing instead of waiting for React hydration (articlepaid's
// exact pattern).
const PUSH_SNIPPET =
  "<script>(adsbygoogle = window.adsbygoogle || []).push({});</scr" + "ipt>";

// Adsterra Native Banner, shown after the third paragraph.
const NATIVE_AD_KEY = "533b579a4ffcc3c134a9961c1a434570";
const NATIVE_AD_AFTER_PARAGRAPH = 3;


const IMAGE_EXTENSIONS = /\.(jpg|jpeg|png|gif|webp|svg)(\?[^\s<>]*)?$/i;

function decodeHtmlEntities(raw: string): string {
  return raw
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");
}

function convertImageUrlsToHtml(raw: string): string {
  return raw.replace(
    /(^|\s|>)(https?:\/\/[^\s<>"']+)(?=\s|$|<)/gi,
    (match, before, url) => {
      if (!IMAGE_EXTENSIONS.test(url)) return match;
      if (/<img[^>]*src=["'][^"']*$/i.test(match) || /\bdata:image\/\b/.test(url)) return match;
      return `${before}<img src="${normalizeMediaUrl(url)}" alt="" loading="lazy" class="rounded-xl max-w-full h-auto my-6 block" />`;
    }
  );
}

function cleanResizableImages(html: string): string {
  return html.replace(
    /<div class="umunsi-resizable-img"[^>]*style="([^"]*)"[^>]*>/gi,
    (match, style) => {
      const widthMatch = style.match(/width\s*:\s*([^;]+)/i);
      const width = widthMatch?.[1]?.trim() || "100%";
      return `<div class="umunsi-resizable-img" style="width: ${width}; max-width: 100%; margin: 1.5rem auto; display: block;">`;
    }
  );
}

function fixEmbedReferrer(html: string): string {
  // YouTube/etc. embeds fail (error 153) when the page's Referrer-Policy
  // strips the Referer; give each iframe a policy that sends the origin.
  return html.replace(/<iframe\b(?![^>]*referrerpolicy)/gi, '<iframe referrerpolicy="strict-origin-when-cross-origin" ');
}

function injectAdsIntoHtml(html: string): string {
  // Write <ins> units directly into the article markup after the chosen
  // paragraphs and at the end — identical to how articlepaid renders them.
  // Units present in the HTML fill on the library's initial pass; units
  // injected later by DOM surgery are claimed but never requested.
  const queue = [...IN_CONTENT_ADS];
  let pIndex = 0;
  let out = html.replace(/<\/p>/gi, (close) => {
    pIndex += 1;
    if (queue.length && queue[0].afterParagraph === pIndex) {
      const ad = queue.shift()!;
      return close + `<div data-umunsi-ad="1" style="display:block;text-align:center;margin:1.5rem 0;">${ad.markup}${PUSH_SNIPPET}</div>`;
    }
    return close;
  });
  out += `<div data-umunsi-ad="1" style="display:block;text-align:center;margin:1.5rem 0;">${END_AD_MARKUP}${PUSH_SNIPPET}</div>`;
  return out;
}

function preprocessArticleHtml(html: string): string {
  const decoded = decodeHtmlEntities(html);
  return fixEmbedReferrer(cleanResizableImages(convertImageUrlsToHtml(decoded)));
}


function pushAd() {
  try {
    (window.adsbygoogle = window.adsbygoogle || []).push({});
  } catch {
    // AdSense not loaded yet
  }
}

function showAdsense(adConfig?: string | null): boolean {
  if (!adConfig) return true;
  try {
    const parsed = typeof adConfig === "string" ? JSON.parse(adConfig) : adConfig;
    return parsed?.showAdsense !== false;
  } catch {
    return true;
  }
}

function showAdsterra(adConfig?: string | null): boolean {
  if (!adConfig) return true;
  try {
    const parsed = typeof adConfig === "string" ? JSON.parse(adConfig) : adConfig;
    return parsed?.showAdsterra !== false;
  } catch {
    return true;
  }
}

export function ArticleContent({ html, isPremium, adConfig, postId }: ArticleContentProps) {
  // Only SSR-deterministic inputs gate the injected markup — subscription
  // state lives in localStorage and is handled client-side in the effect.
  const adsense = !isPremium && showAdsense(adConfig);
  const normalizedHtml = formatArticleHtml(preprocessArticleHtml(html));
  const displayHtml = adsense ? injectAdsIntoHtml(normalizedHtml) : normalizedHtml;
  const containerRef = useRef<HTMLDivElement>(null);
  const [showTipModal, setShowTipModal] = useState(false);

  // Delegated click: "Support Writer" buttons inside the article HTML open the tip modal
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement).closest(".umunsi-tip-btn, [data-umunsi-tip-btn]");
      if (el) {
        e.preventDefault();
        setShowTipModal(true);
      }
    };
    container.addEventListener("click", onClick);
    return () => container.removeEventListener("click", onClick);
  }, [html]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // No ads for premium articles or paid subscribers
    if (isPremium || isSubscribedUser() || !showAdsense(adConfig)) {
      container.querySelectorAll("[data-umunsi-ad]").forEach((el) => el.remove());
      return;
    }

    // The <ins> units are already in the HTML (injected into the markup like
    // articlepaid does). Each push() fills one not-yet-processed unit.
    const pushWaiting = () => {
      container.querySelectorAll("ins.adsbygoogle").forEach((ins) => {
        if (!ins.getAttribute("data-adsbygoogle-status") && !ins.getAttribute("data-ad-status")) {
          pushAd();
        }
      });
    };
    pushWaiting();

    // Retry (library may finish loading after mount) + drop wrappers that
    // came back unfilled so no empty gaps stay in the text.
    const timers = [1500, 4000, 8000].map((ms) =>
      window.setTimeout(() => {
        container.querySelectorAll<HTMLElement>("[data-umunsi-ad]").forEach((wrapper) => {
          const ins = wrapper.querySelector("ins.adsbygoogle");
          if (!ins || ins.getAttribute("data-ad-status") === "unfilled") wrapper.remove();
        });
        pushWaiting();
      }, ms)
    );
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [html, isPremium, adConfig]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    if (isPremium || isSubscribedUser() || !showAdsterra(adConfig)) return;

    container.querySelectorAll("[data-umunsi-native-ad]").forEach((el) => el.remove());
    const paragraphs = container.querySelectorAll("p");
    if (paragraphs.length < NATIVE_AD_AFTER_PARAGRAPH) return;

    const wrapper = document.createElement("div");
    wrapper.className = "my-4 sm:my-5";
    wrapper.setAttribute("data-umunsi-native-ad", "1");

    const script = document.createElement("script");
    script.async = true;
    script.setAttribute("fetchpriority", "high");
    script.setAttribute("data-cfasync", "false");
    script.src = `https://bauval.org/21/${NATIVE_AD_KEY}`;

    const slot = document.createElement("div");
    slot.id = `container-${NATIVE_AD_KEY}`;

    wrapper.appendChild(script);
    wrapper.appendChild(slot);
    paragraphs[NATIVE_AD_AFTER_PARAGRAPH - 1].insertAdjacentElement("afterend", wrapper);

    return () => wrapper.remove();
  }, [html, isPremium, adConfig]);

  return (
    <>
    {!isPremium && <SubscribePrompt />}
    <div
      ref={containerRef}
      className="prose prose-base sm:prose-lg max-w-none text-gray-800 leading-8 space-y-6
        [&_p]:text-[15px] sm:[&_p]:text-[17px] [&_p]:leading-8 [&_p]:mb-6 [&_p]:mt-0 [&_p]:text-gray-800 [&_p]:text-justify
        [&_img]:rounded-xl [&_img]:max-w-full [&_img]:w-full [&_img]:h-auto [&_img]:my-6 [&_img]:block
        [&_figure]:my-8 [&_figure]:mx-auto
        [&_figcaption]:text-sm [&_figcaption]:text-gray-500 [&_figcaption]:italic [&_figcaption]:text-center [&_figcaption]:mt-3 [&_figcaption]:px-4 [&_figcaption]:py-2 [&_figcaption]:bg-gray-50 [&_figcaption]:rounded-lg [&_figcaption]:border-l-4 [&_figcaption]:border-[#e5b60d]/40
        [&_blockquote]:border-l-4 [&_blockquote]:border-[#e5b60d] [&_blockquote]:pl-6 [&_blockquote]:py-2 [&_blockquote]:text-gray-700 [&_blockquote]:italic [&_blockquote]:bg-gray-50/50 [&_blockquote]:rounded-r-lg
        [&_h2]:text-2xl [&_h2]:font-black [&_h2]:text-gray-900 [&_h2]:mt-8 [&_h2]:mb-4
        [&_h3]:text-xl [&_h3]:font-bold [&_h3]:text-gray-900 [&_h3]:mt-6 [&_h3]:mb-3
        [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-2 [&_ul]:text-gray-800
        [&_a]:text-[#e5b60d] [&_a]:font-semibold [&_a]:underline [&_a]:hover:text-[#c9a00c]
        [&_.video-wrapper]:my-8 [&_.video-wrapper]:rounded-xl [&_.video-wrapper]:overflow-hidden
        [&_iframe]:border-0 [&_iframe]:w-full [&_iframe]:h-full [&_iframe]:aspect-video
        [&_.umunsi-resizable-img]:!resize-none [&_.umunsi-resizable-img]:!border-0 [&_.umunsi-resizable-img]:!overflow-visible [&_.umunsi-resizable-img]:!block [&_.umunsi-resizable-img]:my-6
        [&_.umunsi-tip-card]:my-6 [&_.umunsi-tip-card]:!mx-0 [&_.umunsi-tip-card]:w-full [&_.umunsi-tip-card]:flex [&_.umunsi-tip-card]:items-center [&_.umunsi-tip-card]:justify-between [&_.umunsi-tip-card]:gap-4 [&_.umunsi-tip-card]:flex-wrap [&_.umunsi-tip-card]:p-4 [&_.umunsi-tip-card]:border-2 [&_.umunsi-tip-card]:border-[#e5b60d] [&_.umunsi-tip-card]:rounded-2xl [&_.umunsi-tip-card]:bg-gradient-to-br [&_.umunsi-tip-card]:from-amber-50 [&_.umunsi-tip-card]:to-white
        [&_.umunsi-tip-left]:flex [&_.umunsi-tip-left]:items-center [&_.umunsi-tip-left]:gap-3
        [&_.umunsi-tip-badge]:bg-[#e5b60d] [&_.umunsi-tip-badge]:text-white [&_.umunsi-tip-badge]:font-black [&_.umunsi-tip-badge]:text-xs [&_.umunsi-tip-badge]:rounded-lg [&_.umunsi-tip-badge]:px-2.5 [&_.umunsi-tip-badge]:py-1.5
        [&_.umunsi-tip-text]:flex [&_.umunsi-tip-text]:flex-col
        [&_.umunsi-tip-title]:!text-base [&_.umunsi-tip-title]:!font-black [&_.umunsi-tip-title]:!text-gray-900
        [&_.umunsi-tip-sub]:text-xs [&_.umunsi-tip-sub]:text-gray-500
        [&_.umunsi-tip-btn]:bg-[#e5b60d] [&_.umunsi-tip-btn]:!text-white [&_.umunsi-tip-btn]:font-black [&_.umunsi-tip-btn]:text-sm [&_.umunsi-tip-btn]:rounded-xl [&_.umunsi-tip-btn]:px-5 [&_.umunsi-tip-btn]:py-2.5 [&_.umunsi-tip-btn]:cursor-pointer [&_.umunsi-tip-btn]:border-0 [&_.umunsi-tip-btn]:!no-underline [&_.umunsi-tip-btn]:hover:bg-[#c9a00c]"
      dangerouslySetInnerHTML={{ __html: displayHtml }}
    />
    {showTipModal && postId && <TipModal postId={postId} onClose={() => setShowTipModal(false)} />}
    </>
  );
}

