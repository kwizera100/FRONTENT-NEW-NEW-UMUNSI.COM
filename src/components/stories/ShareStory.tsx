"use client";

import { useState } from "react";
import { Check, Copy, Facebook, Send, Share2, Twitter } from "lucide-react";

// Share row for a story page — WhatsApp, Facebook, X, native share, copy link.
// Link previews come from the page's Open Graph tags (cover image + title).
export function ShareStory({ slug, title }: { slug: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const url = `https://www.umunsi.com/stories/${slug}`;
  const text = `${title} — read it on Umunsi Stories`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const i = document.createElement("input");
      i.value = url;
      document.body.appendChild(i);
      i.select();
      document.execCommand("copy");
      i.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const native = async () => {
    if (navigator.share) {
      try { await navigator.share({ title, text, url }); } catch { /* cancelled */ }
    } else {
      copy();
    }
  };

  const btn = "w-10 h-10 rounded-full flex items-center justify-center transition-colors";

  return (
    <div className="mt-4 rounded-2xl border border-gray-100 bg-gray-50/60 p-3">
      <p className="text-[11px] font-black tracking-widest text-gray-500 uppercase flex items-center gap-1.5">
        <Share2 className="w-3.5 h-3.5" /> Share this story
      </p>
      <div className="mt-2 flex items-center gap-2">
        <a
          href={`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`}
          target="_blank"
          rel="noopener noreferrer"
          title="Share on WhatsApp"
          className={`${btn} bg-[#25D366] text-white hover:opacity-90`}
        >
          <Send className="w-4.5 h-4.5" />
        </a>
        <a
          href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}
          target="_blank"
          rel="noopener noreferrer"
          title="Share on Facebook"
          className={`${btn} bg-[#1877F2] text-white hover:opacity-90`}
        >
          <Facebook className="w-4.5 h-4.5" />
        </a>
        <a
          href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`}
          target="_blank"
          rel="noopener noreferrer"
          title="Share on X"
          className={`${btn} bg-black text-white hover:opacity-90`}
        >
          <Twitter className="w-4.5 h-4.5" />
        </a>
        <button onClick={native} title="More share options" className={`${btn} bg-emerald-100 text-emerald-700 hover:bg-emerald-200`}>
          <Share2 className="w-4.5 h-4.5" />
        </button>
        <button onClick={copy} title="Copy link" className={`${btn} bg-white border border-gray-200 text-gray-600 hover:bg-gray-100`}>
          {copied ? <Check className="w-4.5 h-4.5 text-emerald-600" /> : <Copy className="w-4.5 h-4.5" />}
        </button>
      </div>
    </div>
  );
}

