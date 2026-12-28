"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, Feather, Ghost, Heart, Home, ListVideo, Lock, MapPin, ScrollText, Search, UserRound, Users } from "lucide-react";
import { storiesFetch, type Story } from "@/lib/stories";
import { rwf } from "@/lib/d2f";
import { ShareStory } from "@/components/stories/ShareStory";
import { StoriesFooter } from "@/components/stories/StoriesFooter";

export const STORY_CATEGORIES = [
  { id: "URUKUNDO", label: "Urukundo", sub: "Love & romance", icon: Heart, card: "from-rose-500 via-pink-500 to-red-500", chip: "bg-rose-100 text-rose-700" },
  { id: "UMURYANGO", label: "Umuryango", sub: "Family life", icon: Users, card: "from-sky-500 via-blue-500 to-indigo-600", chip: "bg-sky-100 text-sky-700" },
  { id: "IZITEYE UBWOBA", label: "Iziteye ubwoba", sub: "Horror & fear", icon: Ghost, card: "from-slate-800 via-purple-900 to-gray-900", chip: "bg-purple-100 text-purple-700" },
  { id: "INKURU MPAMO", label: "Inkuru mpamo", sub: "Moral tales", icon: ScrollText, card: "from-amber-500 via-orange-500 to-yellow-600", chip: "bg-amber-100 text-amber-700" },
];

export const categoryMeta = (id: string | undefined) =>
  STORY_CATEGORIES.find((c) => c.id === id) || STORY_CATEGORIES[0];

export function StoriesHome() {
  const [stories, setStories] = useState<Story[] | null>(null);
  const [writerIn, setWriterIn] = useState(false);
  const [cat, setCat] = useState<string | null>(null);

  useEffect(() => { setWriterIn(!!localStorage.getItem("umunsi_writer_token")); }, []);
  useEffect(() => {
    storiesFetch<{ stories: Story[] }>("/public")
      .then((d) => setStories(d.stories || []))
      .catch(() => setStories([]));
  }, []);

  const featured = !cat && stories && stories.length ? stories[0] : null;
  const list = stories
    ? (cat ? stories.filter((s) => s.category === cat) : stories.slice(1))
    : [];
  const countOf = (id: string) => (stories || []).filter((s) => s.category === id).length;
  const catMeta = cat ? categoryMeta(cat) : null;

  return (
    <div className="bg-[#f6f7f4] min-h-screen">
      <div className="max-w-md mx-auto bg-white min-h-screen shadow-xl flex flex-col">
        {/* Brand header — "Michou · The Story Teller" */}
        <header className="flex items-center justify-between px-4 pt-4 pb-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black text-lg">M</div>
            <div>
              <p className="font-black text-gray-900 leading-tight tracking-wide">MICHOU</p>
              <p className="text-[10px] font-semibold tracking-[0.2em] text-emerald-700 uppercase">The Story Teller</p>
            </div>
          </div>
          <Link href="/writer" className="flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-black text-emerald-700 hover:bg-emerald-100">
            <UserRound className="w-3.5 h-3.5" /> {writerIn ? "My panel" : "Log in"}
          </Link>
        </header>

        <main className="flex-1 px-4 pb-6">
          {stories === null && (
            <div className="py-20 text-center text-sm text-gray-400">Loading stories…</div>
          )}

          {stories !== null && stories.length === 0 && (
            <div className="py-20 text-center">
              <BookOpen className="w-10 h-10 text-gray-300 mx-auto" />
              <p className="mt-3 font-semibold text-gray-600">No stories yet</p>
              <p className="text-xs text-gray-400 mt-1">New stories are on the way — check back soon.</p>
            </div>
          )}

          {featured && (
            <section className="mt-2">
              <Link href={`/stories/${featured.slug}`} className="block relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={featured.coverImage || "/images/placeholder.jpg"}
                  alt={featured.title}
                  className="w-full aspect-[4/3] object-cover rounded-2xl"
                />
                <span className={`absolute top-2 left-2 text-[10px] font-black px-2.5 py-1 rounded-full ${categoryMeta(featured.category).chip} shadow`}>
                  {categoryMeta(featured.category).label.toUpperCase()}
                </span>
              </Link>
              <h1 className="mt-3 text-2xl font-black text-gray-900">{featured.title}</h1>
              <div className="mt-2 space-y-1 text-sm text-gray-600">
                <p className="flex items-center gap-2"><Feather className="w-4 h-4 text-emerald-600" /><span className="text-gray-400 w-16">Writer</span>{featured.writer || "Michou"}</p>
                <p className="flex items-center gap-2"><ListVideo className="w-4 h-4 text-emerald-600" /><span className="text-gray-400 w-16">Episode</span>{(featured.episodeCount || 1) > 1 ? `EP ${featured.episodeCount}` : "Full story"}</p>
                {featured.place && (
                  <p className="flex items-center gap-2"><MapPin className="w-4 h-4 text-emerald-600" /><span className="text-gray-400 w-16">Place</span>{featured.place}</p>
                )}
              </div>
              <div className="mt-3 flex gap-2">
                <Link
                  href={`/stories/${featured.slug}`}
                  className="flex-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-center py-3 font-bold text-sm flex items-center justify-center gap-2"
                >
                  <BookOpen className="w-4 h-4" /> {featured.freeCount ? "Read FREE" : "Read story"}
                </Link>
                {featured.priceRwf > 0 && (
                  <Link
                    href={`/stories/${featured.slug}`}
                    className="flex-1 rounded-xl border-2 border-emerald-600 text-emerald-700 text-center py-3 font-bold text-sm flex items-center justify-center gap-2"
                  >
                    <Lock className="w-4 h-4" /> Unlock {rwf(featured.priceRwf)}
                  </Link>
                )}
              </div>
              <ShareStory slug={featured.slug} title={featured.title} />
            </section>
          )}

          {/* Category cards */}
          {stories !== null && stories.length > 0 && (
            <section className="mt-6">
              <div className="flex items-baseline justify-between">
                <h2 className="text-xs font-black tracking-widest text-gray-500 uppercase">Categories</h2>
                {cat && (
                  <button onClick={() => setCat(null)} className="text-xs text-emerald-700 font-semibold flex items-center gap-1">
                    <ArrowLeft className="w-3.5 h-3.5" /> All stories
                  </button>
                )}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                {STORY_CATEGORIES.map((c) => {
                  const n = countOf(c.id);
                  const active = cat === c.id;
                  return (
                    <button
                      key={c.id}
                      onClick={() => setCat(active ? null : c.id)}
                      className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${c.card} p-3.5 text-left text-white shadow-md transition-transform active:scale-95 ${active ? "ring-2 ring-emerald-400 ring-offset-2" : ""}`}
                    >
                      <span className="absolute -right-4 -top-4 w-16 h-16 rounded-full bg-white/10" />
                      <span className="absolute -right-1 -bottom-6 w-14 h-14 rounded-full bg-white/10" />
                      <c.icon className="w-6 h-6 relative" />
                      <p className="relative mt-2 font-black text-sm leading-tight">{c.label}</p>
                      <p className="relative text-[10px] text-white/80 font-semibold">{c.sub}</p>
                      <p className="relative mt-1.5 inline-block text-[10px] font-black bg-white/20 rounded-full px-2 py-0.5">
                        {n} {n === 1 ? "story" : "stories"}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Story list — filtered when a category is picked */}
          {list.length > 0 && (
            <section className="mt-6">
              <div className="flex items-baseline justify-between">
                <h2 className="text-xs font-black tracking-widest text-gray-500 uppercase">
                  {catMeta ? `${catMeta.label}` : "More stories"}
                </h2>
                <span className="text-xs text-emerald-700 font-semibold">{list.length} {list.length === 1 ? "story" : "stories"}</span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                {list.map((s) => {
                  const cm = categoryMeta(s.category);
                  return (
                    <Link key={s.id} href={`/stories/${s.slug}`} className="block group">
                      <div className="relative">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={s.coverImage || "/images/placeholder.jpg"}
                          alt={s.title}
                          className="w-full aspect-[3/4] object-cover rounded-xl group-hover:opacity-90"
                        />
                        <span className={`absolute top-2 left-2 text-[9px] font-black px-2 py-0.5 rounded-full ${cm.chip} shadow`}>
                          {cm.label.toUpperCase()}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm font-bold text-gray-900 leading-snug line-clamp-2">{s.title}</p>
                      <p className="text-[11px] text-gray-500 mt-0.5">{s.writer || "Michou"} · {(s.episodeCount || 1) > 1 ? `EP ${s.episodeCount}` : "Full story"}</p>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}

          {cat && stories !== null && list.length === 0 && (
            <p className="mt-6 text-center text-sm text-gray-400">No stories in {catMeta?.label} yet.</p>
          )}

          {stories !== null && stories.length > 0 && (
            <p className="mt-6 text-center text-[11px] text-gray-400">✓ No account needed to read.</p>
          )}

          <StoriesFooter />
        </main>

        {/* App-style bottom bar */}
        <nav className="sticky bottom-0 bg-white border-t border-gray-100 grid grid-cols-4 py-2">
          {[
            { href: "/", label: "Home", icon: Home },
            { href: "/stories", label: "Stories", icon: BookOpen, active: true },
            { href: "/search", label: "Search", icon: Search },
            { href: "/writer", label: "Profile", icon: UserRound },
          ].map((item) => (
            <Link key={item.label} href={item.href} className={`flex flex-col items-center gap-0.5 py-1 ${item.active ? "text-emerald-600" : "text-gray-400"}`}>
              <item.icon className="w-5 h-5" />
              <span className="text-[10px] font-semibold">{item.label}</span>
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}


