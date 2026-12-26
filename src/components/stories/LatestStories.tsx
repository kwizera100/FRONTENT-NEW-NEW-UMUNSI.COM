import Link from "next/link";
import { BookOpen, Lock } from "lucide-react";

type StoryCard = {
  id: string;
  slug: string;
  title: string;
  writer: string;
  place: string;
  coverImage: string;
  priceRwf: number;
  category: string;
  episodeCount: number;
};

const API_BASE = process.env.API_BASE_URL || "https://api.umunsi.com";

async function fetchLatestStories(): Promise<StoryCard[]> {
  try {
    const res = await fetch(`${API_BASE}/api/stories/public`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return data.stories || [];
  } catch {
    return [];
  }
}

function StoryHomeCard({ s }: { s: StoryCard }) {
  return (
    <Link
      href={`/stories/${s.slug}`}
      className="group bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-lg border border-gray-100 transition-shadow w-56 sm:w-64 shrink-0 snap-start"
    >
      <div className="relative aspect-[4/3] bg-emerald-950">
        {s.coverImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={s.coverImage} alt={s.title} className="w-full h-full object-cover" loading="lazy" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <BookOpen className="w-12 h-12 text-emerald-400/60" />
          </div>
        )}
        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/70 text-white text-[10px] font-black uppercase tracking-wider">
          {s.category || "Inkuru"}
        </span>
        <span className="absolute top-2 right-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-black">
          {s.priceRwf > 0 ? (
            <>
              <Lock className="w-3 h-3" /> {Number(s.priceRwf).toLocaleString()} RWF
            </>
          ) : (
            "FREE"
          )}
        </span>
      </div>
      <div className="p-3">
        <p className="font-bold text-gray-900 text-sm leading-snug line-clamp-2 group-hover:text-emerald-700 transition-colors">
          {s.title}
        </p>
        <p className="text-xs text-gray-500 mt-1 truncate">
          {s.writer || "Michou"} {s.place ? `· ${s.place}` : ""}
        </p>
        <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 mt-2">
          <BookOpen className="w-3 h-3" /> {s.episodeCount || 1} {(s.episodeCount || 1) === 1 ? "episode" : "episodes"}
        </p>
      </div>
    </Link>
  );
}

// Server component: latest stories by Michou — newest/updated first. Renders
// nothing when there are no published stories.
export async function LatestStories({ limit, title = "Stories by Michou - The Story Teller" }: { limit?: number; title?: string }) {
  const stories = await fetchLatestStories();
  const items = limit ? stories.slice(0, limit) : stories;
  if (items.length === 0) return null;

  return (
    <section className="px-4 sm:px-6 lg:px-8 py-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg sm:text-xl font-black text-gray-900 uppercase tracking-wide">{title}</h2>
          {limit && stories.length > limit && (
            <Link href="/stories" className="text-sm font-bold text-emerald-700 hover:underline shrink-0">
              See all
            </Link>
          )}
        </div>
        <div className="flex gap-4 overflow-x-auto pb-2 snap-x [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {items.map((s) => (
            <StoryHomeCard key={s.id} s={s} />
          ))}
        </div>
      </div>
    </section>
  );
}

