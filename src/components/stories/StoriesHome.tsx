"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, BookOpen, Feather, Home, ListVideo, Lock, MapPin, Search, UserRound } from "lucide-react";
import { storiesFetch, type Story } from "@/lib/stories";
import { rwf } from "@/lib/d2f";
import { ShareStory } from "@/components/stories/ShareStory";

function firstFree(story: Story) {
  return story.slug;
}

export function StoriesHome() {
  const [stories, setStories] = useState<Story[] | null>(null);

  useEffect(() => {
    storiesFetch<{ stories: Story[] }>("/public")
      .then((d) => setStories(d.stories || []))
      .catch(() => setStories([]));
  }, []);

  const featured = stories && stories.length ? stories[0] : null;
  const rest = stories ? stories.slice(1) : [];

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
          <Bell className="w-5 h-5 text-gray-400" />
        </header>

        <main className="flex-1 px-4 pb-6">
          {stories === null && (
            <div className="py-20 text-center text-sm text-gray-400">Loading stories…</div>
          )}

          {stories !== null && !featured && (
            <div className="py-20 text-center">
              <BookOpen className="w-10 h-10 text-gray-300 mx-auto" />
              <p className="mt-3 font-semibold text-gray-600">No stories yet</p>
              <p className="text-xs text-gray-400 mt-1">New stories are on the way — check back soon.</p>
            </div>
          )}

          {featured && (
            <section className="mt-2">
              <Link href={`/stories/${featured.slug}`} className="block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={featured.coverImage || "/images/placeholder.jpg"}
                  alt={featured.title}
                  className="w-full aspect-[4/3] object-cover rounded-2xl"
                />
              </Link>
              <h1 className="mt-3 text-2xl font-black text-gray-900">{featured.title}</h1>
              <div className="mt-2 space-y-1 text-sm text-gray-600">
                <p className="flex items-center gap-2"><Feather className="w-4 h-4 text-emerald-600" /><span className="text-gray-400 w-16">Writer</span>{featured.writer || "Michou"}</p>
                <p className="flex items-center gap-2"><ListVideo className="w-4 h-4 text-emerald-600" /><span className="text-gray-400 w-16">Episode</span>EP {featured.episodeCount || 1}</p>
                {featured.place && (
                  <p className="flex items-center gap-2"><MapPin className="w-4 h-4 text-emerald-600" /><span className="text-gray-400 w-16">Place</span>{featured.place}</p>
                )}
              </div>
              <div className="mt-3 flex gap-2">
                <Link
                  href={`/stories/${firstFree(featured)}`}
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

          {rest.length > 0 && (
            <section className="mt-6">
              <div className="flex items-baseline justify-between">
                <h2 className="text-xs font-black tracking-widest text-gray-500 uppercase">More stories</h2>
                <span className="text-xs text-emerald-700 font-semibold">See all →</span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                {rest.map((s) => (
                  <Link key={s.id} href={`/stories/${s.slug}`} className="block group">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={s.coverImage || "/images/placeholder.jpg"}
                      alt={s.title}
                      className="w-full aspect-[3/4] object-cover rounded-xl group-hover:opacity-90"
                    />
                    <p className="mt-1.5 text-sm font-bold text-gray-900 leading-snug line-clamp-2">{s.title}</p>
                    <p className="text-[11px] text-gray-500 mt-0.5">{s.writer || "Michou"} · EP {s.episodeCount || 1}</p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {stories !== null && stories.length > 0 && (
            <p className="mt-6 text-center text-[11px] text-gray-400">✓ No account needed to read.</p>
          )}
        </main>

        {/* App-style bottom bar */}
        <nav className="sticky bottom-0 bg-white border-t border-gray-100 grid grid-cols-4 py-2">
          {[
            { href: "/", label: "Home", icon: Home },
            { href: "/stories", label: "Stories", icon: BookOpen, active: true },
            { href: "/search", label: "Search", icon: Search },
            { href: "/artist", label: "Profile", icon: UserRound },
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

