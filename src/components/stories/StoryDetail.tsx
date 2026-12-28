"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, Feather, ListVideo, Lock, MapPin } from "lucide-react";
import { storiesFetch, type Story } from "@/lib/stories";
import { rwf } from "@/lib/d2f";
import { ShareStory } from "@/components/stories/ShareStory";
import { categoryMeta } from "@/components/stories/StoriesHome";
import { StoriesFooter } from "@/components/stories/StoriesFooter";
import { StoryComments } from "@/components/stories/StoryComments";

export function StoryDetail({ slug }: { slug: string }) {
  const [story, setStory] = useState<Story | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    storiesFetch<{ story: Story }>(`/public/story/${slug}`)
      .then((d) => setStory(d.story))
      .catch(() => setMissing(true));
  }, [slug]);

  if (missing) {
    return (
      <div className="min-h-screen bg-[#f6f7f4] flex items-center justify-center p-6">
        <div className="text-center">
          <p className="font-bold text-gray-800">Story not found</p>
          <Link href="/stories" className="mt-3 inline-block text-sm text-emerald-700 font-semibold">← Back to stories</Link>
        </div>
      </div>
    );
  }

  if (!story) {
    return <div className="min-h-screen bg-[#f6f7f4] flex items-center justify-center text-sm text-gray-400">Loading…</div>;
  }

  const episodes = story.episodes || [];
  const firstEp = episodes.find((e) => e.isFree) ?? episodes[0];
  const hasLocked = story.priceRwf > 0 && episodes.some((e) => !e.isFree);

  return (
    <div className="bg-[#f6f7f4] min-h-screen">
      <div className="max-w-md mx-auto bg-white min-h-screen shadow-xl">
        <header className="flex items-center gap-3 px-4 pt-4 pb-2">
          <Link href="/stories" className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center text-gray-600">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <p className="font-black text-gray-900 leading-tight">MICHOU</p>
            <p className="text-[10px] font-semibold tracking-[0.2em] text-emerald-700 uppercase">The Story Teller</p>
          </div>
        </header>

        <main className="px-4 pb-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={story.coverImage || "/images/placeholder.jpg"} alt={story.title} className="w-full aspect-[4/3] object-cover rounded-2xl mt-2" />
          <div className="mt-3 flex items-center gap-2">
            <h1 className="text-2xl font-black text-gray-900">{story.title}</h1>
            <span className={`text-[10px] font-black px-2.5 py-1 rounded-full ${categoryMeta(story.category).chip}`}>
              {categoryMeta(story.category).label.toUpperCase()}
            </span>
          </div>
          <div className="mt-2 space-y-1 text-sm text-gray-600">
            <p className="flex items-center gap-2"><Feather className="w-4 h-4 text-emerald-600" /><span className="text-gray-400 w-16">Writer</span>{story.writer || "Michou"}</p>
            <p className="flex items-center gap-2"><ListVideo className="w-4 h-4 text-emerald-600" /><span className="text-gray-400 w-16">Episodes</span>{episodes.length > 1 ? episodes.length : (episodes[0] && episodes[0].position > 1 ? `EP ${episodes[0].position}` : "Full story")}</p>
            {story.place && (
              <p className="flex items-center gap-2"><MapPin className="w-4 h-4 text-emerald-600" /><span className="text-gray-400 w-16">Place</span>{story.place}</p>
            )}
          </div>
          {story.description && <p className="mt-3 text-sm text-gray-600 leading-relaxed">{story.description}</p>}

          <ShareStory slug={story.slug} title={story.title} />

          {firstEp && (
            <Link
              href={`/stories/${story.slug}/read/${firstEp.position}`}
              className="mt-4 block rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-center py-3 font-bold text-sm"
            >
              {firstEp.isFree ? (episodes.length > 1 ? `Read FREE — EP ${firstEp.position}` : "Read FREE — Full story") : (episodes.length > 1 ? `Start reading — EP ${firstEp.position}` : "Read the story")}
            </Link>
          )}
          {hasLocked && (
            <p className="mt-2 text-center text-xs text-gray-500">
              Full story unlock: <span className="font-bold text-emerald-700">{rwf(story.priceRwf)}</span> via MTN MoMo — {episodes.length > 1 ? "one payment opens every episode." : "one payment opens the whole story."}
            </p>
          )}

          {episodes.length > 1 && (
            <>
              <h2 className="mt-6 text-xs font-black tracking-widest text-gray-500 uppercase">Episodes</h2>
              <div className="mt-2 divide-y divide-gray-100 rounded-2xl border border-gray-100 overflow-hidden">
                {episodes.map((ep) => (
                  <Link key={ep.id} href={`/stories/${story.slug}/read/${ep.position}`} className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50">
                    <span className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center text-xs font-black shrink-0">
                      {ep.position}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-sm font-semibold text-gray-900 truncate">{ep.title || `Episode ${ep.position}`}</span>
                      <span className="block text-[11px] text-gray-400">{ep.isFree ? "Free" : `Locked · unlocks with ${rwf(story.priceRwf)}`}</span>
                    </span>
                    {ep.isFree ? <BookOpen className="w-4 h-4 text-emerald-600 shrink-0" /> : <Lock className="w-4 h-4 text-gray-300 shrink-0" />}
                  </Link>
                ))}
              </div>
            </>
          )}
          {episodes.length === 0 && <p className="px-4 py-6 text-sm text-gray-400 text-center">Not published yet.</p>}
          <StoryComments slug={story.slug} />
          <StoriesFooter />
        </main>
      </div>
    </div>
  );
}


