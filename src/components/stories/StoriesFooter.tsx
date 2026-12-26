"use client";

import { Facebook, Instagram, MessageCircle, Music2, Share2, Twitter } from "lucide-react";

// Uw Michou's social card — sits at the bottom of the stories page.
// WhatsApp is a direct chat link; the social icons open the platform search
// for "Uw Michou The Story Teller" (swap to direct profile URLs when known).
const SEARCH_Q = encodeURIComponent("Uw Michou The Story Teller");
const SOCIALS = [
  { name: "Facebook", icon: Facebook, url: `https://www.facebook.com/search/top?q=${SEARCH_Q}`, bg: "bg-[#1877F2]" },
  { name: "TikTok", icon: Music2, url: `https://www.tiktok.com/search?q=${SEARCH_Q}`, bg: "bg-black" },
  { name: "Instagram", icon: Instagram, url: `https://www.instagram.com/${"uwmichou"}/`, bg: "bg-gradient-to-tr from-yellow-400 via-pink-500 to-purple-600" },
  { name: "X", icon: Twitter, url: `https://x.com/search?q=${SEARCH_Q}`, bg: "bg-gray-900" },
];

const WHATSAPP = "https://wa.me/250786169052?text=" + encodeURIComponent("Muraho Michou! Nkunda inkuru zawe kuri Umunsi Stories.");

export function StoriesFooter() {
  return (
    <footer className="mt-8 mb-4">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-gray-900 via-emerald-950 to-gray-900 p-5 text-white shadow-lg">
        <span className="absolute -top-6 -right-6 w-24 h-24 rounded-full bg-emerald-500/10" />
        <span className="absolute -bottom-8 -left-4 w-20 h-20 rounded-full bg-emerald-500/10" />

        <div className="relative flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-emerald-600 flex items-center justify-center font-black text-xl shrink-0">M</div>
          <div>
            <p className="font-black leading-tight">UW MICHOU</p>
            <p className="text-[10px] font-semibold tracking-[0.2em] text-emerald-400 uppercase">The Story Teller</p>
          </div>
        </div>

        <p className="relative mt-3 text-xs text-gray-300 leading-relaxed">
          Follow Michou and never miss a new story — or chat directly on WhatsApp.
        </p>

        <div className="relative mt-4 flex items-center gap-2.5">
          {SOCIALS.map((s) => (
            <a
              key={s.name}
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              title={s.name}
              className={`w-10 h-10 rounded-full ${s.bg} flex items-center justify-center hover:scale-110 transition-transform`}
            >
              <s.icon className="w-4.5 h-4.5 text-white" />
            </a>
          ))}
        </div>

        <a
          href={WHATSAPP}
          target="_blank"
          rel="noopener noreferrer"
          className="relative mt-4 flex items-center justify-center gap-2 rounded-2xl bg-[#25D366] hover:bg-[#1ebe5b] text-white font-bold py-3 text-sm transition-colors"
        >
          <MessageCircle className="w-5 h-5" />
          Chat on WhatsApp — 0786 169 052
        </a>
      </div>

      <p className="mt-3 text-center text-[10px] text-gray-400 flex items-center justify-center gap-1">
        <Share2 className="w-3 h-3" /> Umunsi Stories · Michou — The Story Teller
      </p>
    </footer>
  );
}

