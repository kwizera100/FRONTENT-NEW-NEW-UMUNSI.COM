import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { MusicUnlock } from "@/components/music/MusicUnlock";

export const dynamic = "force-dynamic";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "https://api.umunsi.com/api";
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_APP_URL || "https://www.umunsi.com";

type Props = { params: { artist: string; song: string } };

const getPage = cache(async (artist: string, song: string) => {
  try {
    const res = await fetch(
      `${API_BASE}/d2f/public/page/${encodeURIComponent(artist)}/${encodeURIComponent(song)}`,
      {
        headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36", Accept: "application/json" },
        cache: "no-store",
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    return data?.success ? data : null;
  } catch {
    return null;
  }
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await getPage(params.artist, params.song);
  if (!data) return { title: "Music not found" };

  const { artist, release } = data;
  const title = `${release.title} - ${artist.stageName}`;
  const kind = release.mediaType === "VIDEO" ? "video" : "song";
  const description =
    release.description ||
    `Unlock the full ${kind} "${release.title}" by ${artist.stageName} before the official release, only on Umunsi.com.`;
  const url = `${SITE_URL}/music/${artist.slug}/${release.slug}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: release.mediaType === "VIDEO" ? "video.other" : "music.song",
      locale: "rw_RW",
      url,
      title,
      description,
      siteName: "Umunsi.com",
      images: [{ url: release.coverUrl, alt: title }],
    },
    twitter: { card: "summary_large_image", site: "@umunsi", title, description, images: [release.coverUrl] },
  };
}

export default async function MusicPage({ params }: Props) {
  const data = await getPage(params.artist, params.song);
  if (!data) notFound();

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <header className="border-b border-gray-100 px-4 py-3">
        <div className="max-w-xl mx-auto flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/umunsi-logo.jpg" alt="Umunsi.com" className="h-9 w-auto" />
          </Link>
          <span className="text-xs font-bold uppercase tracking-wider text-gray-400">Music pre-sale</span>
        </div>
      </header>

      <main className="max-w-xl mx-auto px-4 py-6 sm:py-10">
        <MusicUnlock artist={data.artist} release={data.release} serverTime={data.serverTime} />
      </main>

      <footer className="border-t border-gray-100 px-4 py-6 text-center text-xs text-gray-400">
        Sold directly by the artist on{" "}
        <Link href="/" className="font-semibold text-gray-600 hover:text-blue-600">
          Umunsi.com
        </Link>
      </footer>
    </div>
  );
}
