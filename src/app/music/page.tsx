import type { Metadata } from "next";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { fetchMusicForSale, ReleaseCard } from "@/components/music/MusicForSale";
import { ArtistBanner } from "@/components/music/ArtistBanner";
import { Music } from "lucide-react";

export const runtime = "edge";

export const metadata: Metadata = {
  title: "Music for sale - Umunsi for Artists",
  description:
    "Buy new Rwandan music directly from the artists. Pay with MTN Mobile Money and unlock the full song or video - artists keep 70% of every sale.",
  openGraph: {
    title: "Music for sale - Umunsi for Artists",
    description:
      "Buy new music directly from the artists on Umunsi.com. MTN MoMo checkout, artists earn 70%.",
    url: "https://www.umunsi.com/music",
    siteName: "Umunsi.com",
    images: [{ url: "https://www.umunsi.com/images/umunsi-logo.jpg", width: 1200, height: 630 }],
    type: "website",
  },
};

export const revalidate = 60;

export default async function MusicCatalogPage() {
  const releases = await fetchMusicForSale();

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />
      <main className="flex-1">
        <section className="bg-[#0b0718] px-4 sm:px-6 lg:px-8 py-10 text-center">
          <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-amber-400 mb-2">Umunsi for Artists - D2F</p>
          <h1 className="text-3xl sm:text-4xl font-black text-white">Music for sale</h1>
          <p className="text-white/60 text-sm mt-3 max-w-xl mx-auto">
            Pay with MTN Mobile Money and unlock the full song or video instantly. Every purchase pays the artist directly -
            they keep 70%.
          </p>
        </section>

        <section className="px-4 sm:px-6 lg:px-8 py-8">
          <div className="max-w-5xl mx-auto">
            {releases.length === 0 ? (
              <div className="text-center py-16 text-gray-400">
                <Music className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p className="font-semibold">No songs on pre-sale right now - check back soon.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {releases.map((r) => (
                  <ReleaseCard key={r.id} r={r} />
                ))}
              </div>
            )}
          </div>
        </section>

        <ArtistBanner />
      </main>
      <Footer />
    </div>
  );
}
