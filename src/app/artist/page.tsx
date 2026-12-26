import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Clock, Coins, Link2, Lock, Music4, Smartphone, Upload, Wallet } from "lucide-react";
import { ArtistShare } from "@/components/music/ArtistShare";

export const dynamic = "force-static";
export const revalidate = 3600;

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_APP_URL || "https://www.umunsi.com";
const TITLE = "Umunsi for Artists - Sell your music directly to fans";
const DESCRIPTION =
  "Upload your unreleased song or video on Umunsi.com, set your price, and share one link. Fans unlock it with MTN MoMo - you keep 70% of every sale.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: `${SITE_URL}/artist` },
  openGraph: {
    type: "website",
    url: `${SITE_URL}/artist`,
    title: TITLE,
    description: DESCRIPTION,
    siteName: "Umunsi.com",
    images: [{ url: `${SITE_URL}/images/umunsi-logo.jpg`, alt: TITLE }],
  },
  twitter: {
    card: "summary_large_image",
    site: "@umunsi",
    title: TITLE,
    description: DESCRIPTION,
    images: [`${SITE_URL}/images/umunsi-logo.jpg`],
  },
};

const steps = [
  { icon: Upload, title: "1. Upload", text: "Your full song (MP3, WAV) or video (MP4), cover art, your price, and the day the pre-sale ends." },
  { icon: Link2, title: "2. Share one link", text: "Post it on WhatsApp, Instagram, TikTok, X. Fans see your cover art and a countdown." },
  { icon: Wallet, title: "3. Get paid", text: "Fans unlock with MTN MoMo. You keep 70% and withdraw to your own MoMo whenever you like." },
];

const features = [
  { icon: Lock, title: "No leaks", text: "Fans can only listen or watch - no downloads, no free preview. The file is deleted when the pre-sale ends." },
  { icon: Smartphone, title: "MTN MoMo", text: "Fans pay in seconds with the phone they already have." },
  { icon: Clock, title: "You set the date", text: "Choose when the pre-sale closes. Afterwards your page can point to YouTube or Spotify." },
  { icon: Coins, title: "70% is yours", text: "You see every sale live in your dashboard and withdraw with a security PIN." },
];

export default function ArtistLandingPage() {
  return (
    <div className="min-h-screen bg-ink-900 text-white">
      <header className="px-4 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Link href="/">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/umunsi-logo.jpg" alt="Umunsi.com" className="h-10 w-auto rounded" />
          </Link>
          <Link href="/artist/login" className="text-sm font-bold text-blue-300 hover:text-white transition-colors">
            Log in
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 pb-16">
        <div className="text-center pt-8 sm:pt-14">
          <p className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#e5b60d]/15 border border-[#e5b60d]/30 text-[#e5b60d] text-xs font-black uppercase tracking-[0.2em] mb-6">
            <Music4 className="w-4 h-4" /> Umunsi for Artists
          </p>
          <h1 className="text-3xl sm:text-5xl font-black font-display leading-tight">
            Sell your music <span className="text-[#e5b60d]">directly</span> to your fans
          </h1>
          <p className="mt-4 text-blue-200/80 text-base sm:text-lg max-w-2xl mx-auto">{DESCRIPTION}</p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/artist/login"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 bg-blue-600 hover:bg-blue-500 rounded-xl font-bold text-base transition-colors"
            >
              Start selling now <ArrowRight className="w-5 h-5" />
            </Link>
            <ArtistShare />
            <Link href="/music" className="text-sm font-bold text-white/80 underline underline-offset-4 hover:text-white w-fit">
              Browse songs on sale
            </Link>
          </div>
          <p className="mt-3 text-xs text-blue-200/50">Free to join - no upfront cost</p>
        </div>

        <div className="grid sm:grid-cols-3 gap-4 mt-16">
          {steps.map((s) => (
            <div key={s.title} className="rounded-2xl bg-white/5 border border-white/10 p-6">
              <s.icon className="w-8 h-8 text-[#e5b60d] mb-4" />
              <p className="font-bold text-lg">{s.title}</p>
              <p className="text-sm text-blue-200/70 mt-2">{s.text}</p>
            </div>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 gap-4 mt-6">
          {features.map((f) => (
            <div key={f.title} className="rounded-2xl bg-white/5 border border-white/10 p-6 flex gap-4">
              <f.icon className="w-7 h-7 text-blue-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">{f.title}</p>
                <p className="text-sm text-blue-200/70 mt-1">{f.text}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-14 rounded-2xl bg-gradient-to-br from-blue-600 to-blue-800 p-8 text-center">
          <p className="text-2xl sm:text-3xl font-black font-display">Your fans are ready.</p>
          <p className="text-blue-100 mt-2">One link. One price. You keep 70% of every sale.</p>
          <Link
            href="/artist/login"
            className="mt-6 inline-flex items-center gap-2 px-8 py-4 bg-white text-blue-700 rounded-xl font-bold hover:bg-blue-50 transition-colors"
          >
            Create your artist page <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </main>
    </div>
  );
}
