import Link from "next/link";
import { ArrowRight } from "lucide-react";

// Compact leaderboard-style promo for the D2F artist program. Server
// component so it can be dropped into any page without client JavaScript.
export function ArtistBanner() {
  return (
    <section className="px-4 sm:px-6 lg:px-8 py-4" aria-label="Umunsi for Artists">
      <Link
        href="/artist"
        className="relative block max-w-5xl mx-auto rounded-xl overflow-hidden bg-[#0b0718] border border-purple-900/50 shadow-lg hover:shadow-xl transition-shadow"
      >
        {/* glow accents */}
        <div aria-hidden className="absolute -left-10 -bottom-14 w-64 h-40 rounded-full bg-purple-600/40 blur-3xl" />
        <div aria-hidden className="absolute left-24 -bottom-16 w-64 h-36 rounded-full bg-orange-500/30 blur-3xl" />
        <div aria-hidden className="absolute right-0 -top-10 w-48 h-36 rounded-full bg-fuchsia-600/30 blur-3xl" />

        <div className="relative flex items-center gap-4 sm:gap-6 px-4 sm:px-6 py-3 sm:py-4">
          <div className="shrink-0 leading-none hidden sm:block">
            <p className="text-2xl font-black italic tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white via-fuchsia-400 to-orange-400">
              D2F
            </p>
            <p className="text-[8px] font-bold uppercase tracking-[0.22em] text-purple-300/80 mt-1">
              For artists - For music
            </p>
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-[10px] sm:text-xs font-black uppercase tracking-[0.18em] text-white/90">
              Artists earn{" "}
              <span className="text-lg sm:text-2xl align-middle font-black italic text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-fuchsia-400 to-orange-400">
                70%
              </span>
            </p>
            <p className="text-sm sm:text-lg font-black text-[#ffb020] uppercase leading-tight truncate">
              Your music, your money
            </p>
            <p className="text-[8px] sm:text-[10px] font-semibold uppercase tracking-[0.2em] text-white/50 mt-0.5 hidden sm:block">
              Keep more of what you create
            </p>
          </div>

          <span className="shrink-0 inline-flex items-center gap-1.5 px-4 sm:px-6 py-2.5 sm:py-3 rounded-full bg-gradient-to-r from-fuchsia-600 via-purple-600 to-orange-500 text-white text-xs sm:text-sm font-black shadow-[0_0_18px_rgba(168,85,247,0.6)]">
            JOIN NOW <ArrowRight className="w-4 h-4" />
          </span>
        </div>
      </Link>
    </section>
  );
}
