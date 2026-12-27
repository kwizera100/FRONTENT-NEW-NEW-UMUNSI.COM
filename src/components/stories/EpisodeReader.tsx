"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronLeft, ChevronRight, Lock } from "lucide-react";
import { storiesFetch, storyTokenKey, type Story, type StoryEpisode } from "@/lib/stories";
import { rwf } from "@/lib/d2f";
import { UnlockBox } from "@/components/stories/UnlockBox";
import { StoryComments } from "@/components/stories/StoryComments";

export function EpisodeReader({ slug, position }: { slug: string; position: number }) {
  const [story, setStory] = useState<Story | null>(null);
  const [episode, setEpisode] = useState<StoryEpisode | null>(null);
  const [locked, setLocked] = useState(false);
  const [missing, setMissing] = useState(false);

  const load = useCallback(async (token?: string) => {
    try {
      const sd = await storiesFetch<{ story: Story }>(`/public/story/${slug}`);
      setStory(sd.story);
      const t = token ?? localStorage.getItem(storyTokenKey(sd.story.id)) ?? "";
      const ed = await storiesFetch<{ episode: StoryEpisode }>(
        `/public/story/${slug}/read/${position}${t ? `?token=${encodeURIComponent(t)}` : ""}`
      );
      setEpisode(ed.episode);
      setLocked(false);
    } catch (e: any) {
      if (e?.code === "LOCKED") setLocked(true);
      else setMissing(true);
    }
  }, [slug, position]);

  useEffect(() => { load(); }, [load]);

  if (missing) {
    return (
      <div className="min-h-screen bg-[#f6f7f4] flex items-center justify-center p-6">
        <div className="text-center">
          <p className="font-bold text-gray-800">Episode not found</p>
          <Link href={`/stories/${slug}`} className="mt-3 inline-block text-sm text-emerald-700 font-semibold">← Back to the story</Link>
        </div>
      </div>
    );
  }

  const episodes = story?.episodes || [];
  const idx = episodes.findIndex((e) => e.position === position);
  const prev = idx > 0 ? episodes[idx - 1] : null;
  const next = idx >= 0 && idx < episodes.length - 1 ? episodes[idx + 1] : null;

  return (
    <div className="bg-[#f6f7f4] min-h-screen">
      <div className="max-w-md mx-auto bg-white min-h-screen shadow-xl">
        <header className="flex items-center gap-3 px-4 pt-4 pb-2 border-b border-gray-50">
          <Link href={`/stories/${slug}`} className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center text-gray-600">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="min-w-0">
            <p className="font-black text-gray-900 leading-tight truncate">{story?.title || "…"}</p>
            <p className="text-[10px] font-semibold tracking-[0.2em] text-emerald-700 uppercase">The Story Teller</p>
          </div>
        </header>

        <main className="px-5 py-6">
          {locked && story ? (
            <div className="pt-6">
              <div className="mx-auto w-14 h-14 rounded-2xl bg-emerald-50 flex items-center justify-center">
                <Lock className="w-7 h-7 text-emerald-600" />
              </div>
              <h1 className="mt-4 text-xl font-black text-gray-900 text-center">{(story.episodes || []).length > 1 ? "This episode is locked" : "This story is locked"}</h1>
              <p className="mt-1 text-sm text-gray-500 text-center">
                Unlock the whole story for <span className="font-bold text-emerald-700">{rwf(story.priceRwf)}</span> — {(story.episodes || []).length > 1 ? "every episode, forever." : "one payment, forever."}
              </p>
              <div className="mt-4">
                <UnlockBox story={story} onUnlocked={(t) => load(t)} />
              </div>
            </div>
          ) : episode ? (
            <article>
              {episodes.length > 1 && (
                <p className="text-[11px] font-black tracking-widest text-emerald-700 uppercase">Episode {episode.position}</p>
              )}
              <h1 className="mt-1 text-2xl font-black text-gray-900">{episode.title && episode.title !== "Full story" ? episode.title : (episodes.length > 1 ? `Episode ${episode.position}` : story?.title || "")}</h1>
              <div
                className="mt-5 text-gray-800 leading-8 text-[15px] space-y-4 select-none"
                onContextMenu={(e) => e.preventDefault()}
              >
                {(episode.body || "").split(/\n\s*\n+/).map((para, i) => (
                  <p key={i}>
                    {para.split("\n").map((line, j) => (
                      <span key={j}>{j > 0 ? <br /> : null}{line}</span>
                    ))}
                  </p>
                ))}
              </div>
            <StoryComments slug={slug} episodeId={episode.id} />
            </article>
          ) : (
            <p className="py-20 text-center text-sm text-gray-400">Loading…</p>
          )}
        </main>

        {episode && episodes.length > 1 && (
          <nav className="sticky bottom-0 bg-white border-t border-gray-100 px-4 py-3 flex items-center justify-between">
            {prev ? (
              <Link href={`/stories/${slug}/read/${prev.position}`} className="flex items-center gap-1 text-sm font-semibold text-gray-600">
                <ChevronLeft className="w-4 h-4" /> EP {prev.position}
              </Link>
            ) : <span />}
            <span className="text-[11px] text-gray-400 font-semibold">EP {position} / {episodes.length}</span>
            {next ? (
              <Link href={`/stories/${slug}/read/${next.position}`} className="flex items-center gap-1 text-sm font-bold text-emerald-700">
                EP {next.position} <ChevronRight className="w-4 h-4" />
              </Link>
            ) : <span />}
          </nav>
        )}
      </div>
    </div>
  );
}


