import Link from "next/link";
import { Lock, Music, PlayCircle, Timer } from "lucide-react";

type SaleRelease = {
  id: string;
  slug: string;
  title: string;
  type: "AUDIO" | "VIDEO";
  releaseKind?: "SINGLE" | "EP" | "ALBUM";
  trackCount?: number;
  priceRwf: number;
  coverUrl: string;
  presaleEndsAt: string;
  artistName: string;
  artistSlug: string;
  path: string;
};

const API_BASE = process.env.API_BASE_URL || "https://api.umunsi.com";

export async function fetchMusicForSale(): Promise<SaleRelease[]> {
  try {
    const res = await fetch(`${API_BASE}/api/d2f/public/releases`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return data.releases || [];
  } catch {
    return [];
  }
}

export function ReleaseCard({ r, fixed }: { r: SaleRelease; fixed?: boolean }) {
  return (
    <Link
      href={r.path}
      className={`group bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-lg border border-gray-100 transition-shadow ${fixed ? "w-56 sm:w-64 shrink-0 snap-start" : ""}`}
    >
      <div className="relative aspect-[4/3] bg-[#0b0718]">
        {r.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={r.coverUrl} alt={r.title} className="w-full h-full object-cover" loading="lazy" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Music className="w-12 h-12 text-purple-400/60" />
          </div>
        )}
        <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          <PlayCircle className="w-12 h-12 text-white drop-shadow" />
        </div>
        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/70 text-white text-[10px] font-black uppercase tracking-wider">
          {r.releaseKind && r.releaseKind !== "SINGLE" ? `${r.releaseKind} · ${r.type}` : r.type}
        </span>
        <span className="absolute top-2 right-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500 text-white text-[10px] font-black">
          <Lock className="w-3 h-3" /> {Number(r.priceRwf).toLocaleString()} RWF
        </span>
      </div>
      <div className="p-3">
        <p className="font-bold text-gray-900 text-sm leading-snug line-clamp-2 group-hover:text-blue-600 transition-colors">
          {r.title}
        </p>
        <p className="text-xs text-gray-500 mt-1 truncate">{r.artistName}</p>
        <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-purple-600 mt-2">
          <Timer className="w-3 h-3" /> {(r.trackCount || 0) > 1 ? `${r.trackCount} tracks - ` : ""}On pre-sale - unlocks after payment
        </p>
      </div>
    </Link>
  );
}

// Server component: YouTube-style grid of every song/video currently on
// direct-to-fan pre-sale. Renders nothing when the catalog is empty.
export async function MusicForSale({ limit, title = "Music for sale - direct from the artist" }: { limit?: number; title?: string }) {
  const releases = await fetchMusicForSale();
  const items = limit ? releases.slice(0, limit) : releases;
  if (items.length === 0) return null;

  return (
    <section className="px-4 sm:px-6 lg:px-8 py-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg sm:text-xl font-black text-gray-900 uppercase tracking-wide">{title}</h2>
          {limit && releases.length > limit && (
            <Link href="/music" className="text-sm font-bold text-blue-600 hover:underline shrink-0">
              See all
            </Link>
          )}
        </div>
        <div className="flex gap-4 overflow-x-auto pb-2 snap-x [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {items.map((r) => (
            <ReleaseCard key={r.id} r={r} fixed />
          ))}
        </div>
      </div>
    </section>
  );
}

