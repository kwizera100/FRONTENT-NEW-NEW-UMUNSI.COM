"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Copy, Download, ExternalLink, Loader2, Lock, Music, PlayCircle, Smartphone, Video } from "lucide-react";
import { D2fError, d2fFetch, rwf, type D2fRelease } from "@/lib/d2f";

interface Props {
  artist: { stageName: string; slug: string; bio: string; photoUrl: string };
  release: D2fRelease;
  serverTime: string;
}

type Phase = "idle" | "sending" | "waiting" | "error";

const POLL_MS = 4000;
const MAX_POLLS = 45;

function externalLabel(url: string) {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    if (host.includes("youtube") || host === "youtu.be") return "Watch on YouTube";
    if (host.includes("spotify")) return "Listen on Spotify";
    if (host.includes("apple")) return "Listen on Apple Music";
    if (host.includes("audiomack")) return "Listen on Audiomack";
  } catch {}
  return "Listen now";
}

export function MusicUnlock({ artist, release, serverTime }: Props) {
  const accessKey = `d2f_access_${release.id}`;
  const receiptKey = `d2f_receipt_${release.id}`;
  const pendingKey = `d2f_pending_${release.id}`;
  const isVideo = release.mediaType === "VIDEO";
  const endsAt = new Date(release.presaleEndsAt).getTime();

  // Countdown runs on the server clock so a wrong phone clock cannot shift it.
  const clockOffset = useRef(new Date(serverTime).getTime() - Date.now());
  const [now, setNow] = useState(() => new Date(serverTime).getTime());
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState("");
  const [msisdn, setMsisdn] = useState("");
  const [streamUrl, setStreamUrl] = useState("");
  const [trackUrls, setTrackUrls] = useState<{ id: string; title: string; url: string }[]>([]);
  const [curTrack, setCurTrack] = useState(0);
  const [receipt, setReceipt] = useState("");
  const [showRestore, setShowRestore] = useState(false);
  const [restoreCode, setRestoreCode] = useState("");
  const [copied, setCopied] = useState(false);
  const pollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const refreshedStream = useRef(false);

  const ended = !release.available || now >= endsAt;
  const playerSrc = trackUrls.length ? (trackUrls[curTrack] ? trackUrls[curTrack].url : trackUrls[0].url) : streamUrl;

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now() + clockOffset.current), 1000);
    return () => clearInterval(timer);
  }, []);

  const openStream = useCallback(
    async (token: string) => {
      try {
        const data = await d2fFetch<{ url: string; tracks?: { id: string; title: string; url: string }[] }>(`/public/releases/${release.id}/stream-token`, {
          method: "POST",
          token,
          body: {},
        });
        setStreamUrl(data.url);
        setTrackUrls(data.tracks || []);
        setPhase("idle");
        setError("");
      } catch (err) {
        if (err instanceof D2fError && err.status === 401) {
          localStorage.removeItem(accessKey);
          setStreamUrl("");
        } else if (!(err instanceof D2fError && err.status === 410)) {
          setError(err instanceof Error ? err.message : "Could not start playback");
        }
      }
    },
    [accessKey, release.id]
  );

  const poll = useCallback(
    (referenceId: string, attempt: number) => {
      pollTimer.current = setTimeout(async () => {
        try {
          const data = await d2fFetch<{ status: string; accessToken?: string; receiptCode?: string; ended?: boolean }>(
            `/public/payments/${referenceId}`
          );
          if (data.status === "SUCCESS") {
            localStorage.removeItem(pendingKey);
            if (data.accessToken) {
              localStorage.setItem(accessKey, data.accessToken);
              localStorage.setItem(receiptKey, data.receiptCode || "");
              setReceipt(data.receiptCode || "");
              await openStream(data.accessToken);
            } else {
              setPhase("error");
              setError("Payment received, but this pre-sale has just ended. Contact Umunsi support for help.");
            }
            return;
          }
          if (data.status === "FAILED") {
            localStorage.removeItem(pendingKey);
            setPhase("error");
            setError("The payment was not completed. Check your MoMo balance and try again.");
            return;
          }
        } catch {
          // Network hiccup: keep waiting, the payment may still go through.
        }
        if (attempt >= MAX_POLLS) {
          setPhase("error");
          setError("Still waiting for MoMo. If you approved the payment, reload this page in a minute.");
          return;
        }
        poll(referenceId, attempt + 1);
      }, POLL_MS);
    },
    [accessKey, openStream, pendingKey, receiptKey]
  );

  // Restore access, or resume a payment that was started before a reload.
  useEffect(() => {
    if (ended) return;
    const token = localStorage.getItem(accessKey);
    if (token) {
      setReceipt(localStorage.getItem(receiptKey) || "");
      openStream(token);
      return;
    }
    const pending = localStorage.getItem(pendingKey);
    if (pending) {
      setPhase("waiting");
      poll(pending, 0);
    }
    return () => {
      if (pollTimer.current) clearTimeout(pollTimer.current);
    };
    // Runs once per release: `ended` flipping must not restart a payment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [release.id]);

  const pay = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setPhase("sending");
    try {
      const data = await d2fFetch<{ referenceId: string }>(`/public/releases/${release.id}/pay`, {
        method: "POST",
        body: { msisdn },
      });
      localStorage.setItem(pendingKey, data.referenceId);
      setPhase("waiting");
      poll(data.referenceId, 0);
    } catch (err) {
      setPhase("error");
      setError(err instanceof Error ? err.message : "Payment failed");
      if (err instanceof D2fError && err.code === "ALREADY_PAID") setShowRestore(true);
    }
  };

  const restore = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setPhase("sending");
    try {
      const data = await d2fFetch<{ accessToken: string; receiptCode: string }>(`/public/releases/${release.id}/restore`, {
        method: "POST",
        body: { msisdn, receiptCode: restoreCode },
      });
      localStorage.setItem(accessKey, data.accessToken);
      localStorage.setItem(receiptKey, data.receiptCode);
      setReceipt(data.receiptCode);
      await openStream(data.accessToken);
    } catch (err) {
      setPhase("error");
      setError(err instanceof Error ? err.message : "Could not restore access");
    }
  };

  // A stream link lasts a few hours; get a fresh one once if playback breaks.
  const onPlayerError = () => {
    const token = localStorage.getItem(accessKey);
    if (!token || refreshedStream.current) return;
    refreshedStream.current = true;
    openStream(token);
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href.split("?")[0]);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const left = Math.max(0, endsAt - now);
  const countdown = [
    { label: "Days", value: Math.floor(left / 86400000) },
    { label: "Hours", value: Math.floor((left % 86400000) / 3600000) },
    { label: "Min", value: Math.floor((left % 3600000) / 60000) },
    { label: "Sec", value: Math.floor((left % 60000) / 1000) },
  ];
  const unlocked = Boolean(streamUrl) && !ended;
  const noDownload = (e: React.MouseEvent) => e.preventDefault();

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        {artist.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={artist.photoUrl} alt={artist.stageName} className="w-14 h-14 rounded-full object-cover object-top border border-gray-200" />
        ) : (
          <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center">
            <Music className="w-6 h-6 text-gray-400" />
          </div>
        )}
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wider text-gray-400">Artist</p>
          <p className="text-lg font-bold text-gray-900 truncate">{artist.stageName}</p>
        </div>
      </div>

      {unlocked && isVideo ? (
        <video
          src={playerSrc}
          poster={release.coverUrl}
          controls
          playsInline
          controlsList="nodownload noremoteplayback"
          disablePictureInPicture
          onContextMenu={noDownload}
          onError={onPlayerError}
          className="w-full rounded-2xl bg-black aspect-video"
        />
      ) : (
        <div className="relative rounded-2xl overflow-hidden bg-gray-100 aspect-square">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={release.coverUrl} alt={release.title} className="w-full h-full object-cover" onContextMenu={noDownload} draggable={false} />
          {!unlocked && (
            <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center text-white">
              <div className="w-16 h-16 rounded-full bg-white/15 backdrop-blur flex items-center justify-center mb-3">
                {ended ? (isVideo ? <Video className="w-7 h-7" /> : <Music className="w-7 h-7" />) : <Lock className="w-7 h-7" />}
              </div>
              <p className="text-sm font-bold">{ended ? "Pre-sale ended" : isVideo ? "Full video locked" : "Full song locked"}</p>
            </div>
          )}
        </div>
      )}

      <div>
        <div className="flex items-center gap-2 flex-wrap">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 leading-tight break-words">{release.title}</h1>
          {release.releaseKind && release.releaseKind !== "SINGLE" && (
            <span className="px-2.5 py-1 rounded-lg bg-purple-100 text-purple-700 text-xs font-black uppercase tracking-wider shrink-0">
              {release.releaseKind === "EP" ? "EP" : "Album"}
            </span>
          )}
        </div>
        {release.description && <p className="mt-2 text-gray-600 whitespace-pre-line break-words">{release.description}</p>}
      </div>

      {unlocked && !isVideo && (
        <audio
          src={playerSrc}
          controls
          controlsList="nodownload noremoteplayback"
          onContextMenu={noDownload}
          onError={onPlayerError}
          className="w-full"
        />
      )}

      {(release.tracks || []).length > 0 && (
        <div className="rounded-2xl border border-gray-200 overflow-hidden">
          <p className="px-4 py-2.5 bg-gray-50 text-[11px] font-black uppercase tracking-wider text-gray-500 border-b border-gray-100">
            Track list - {release.tracks!.length} tracks
          </p>
          <div className="divide-y divide-gray-100">
            {release.tracks!.map((t, i) => (
              <button
                key={t.id}
                type="button"
                disabled={!unlocked || trackUrls.length === 0}
                onClick={() => setCurTrack(i)}
                className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${
                  unlocked && curTrack === i ? "bg-blue-50" : unlocked ? "hover:bg-gray-50" : "opacity-60 cursor-not-allowed"
                }`}
              >
                <span className="w-6 text-xs font-black text-gray-400 shrink-0">{i + 1}.</span>
                {unlocked && curTrack === i ? (
                  <PlayCircle className="w-5 h-5 text-blue-600 shrink-0" />
                ) : unlocked ? (
                  <PlayCircle className="w-5 h-5 text-gray-300 shrink-0" />
                ) : (
                  <Lock className="w-4 h-4 text-gray-300 shrink-0" />
                )}
                <span className={`text-sm font-semibold truncate ${unlocked && curTrack === i ? "text-blue-700" : "text-gray-800"}`}>
                  {t.title}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {unlocked && (
        <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          <p className="font-bold flex items-center gap-2">
            <Check className="w-4 h-4" /> Unlocked. Enjoy until the pre-sale ends.
          </p>
          {receipt && (
            <p className="mt-1">
              Receipt code: <span className="font-mono font-bold">{receipt}</span>. Keep it to open this on another phone.
            </p>
          )}
          {playerSrc && !ended && (
            <a
              href={`${playerSrc}&dl=1`}
              download
              className="mt-3 inline-flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-green-700 transition-colors"
            >
              <Download className="w-4 h-4" /> Download {trackUrls.length ? `track ${curTrack + 1}` : isVideo ? "video" : "song"} to your device
            </a>
          )}
        </div>
      )}

      {!ended && (
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">Pre-sale ends in</p>
          <div className="grid grid-cols-4 gap-2">
            {countdown.map((part) => (
              <div key={part.label} className="rounded-xl border border-gray-200 py-3 text-center">
                <p className="text-2xl font-bold text-gray-900 tabular-nums">{String(part.value).padStart(2, "0")}</p>
                <p className="text-[11px] font-semibold uppercase text-gray-400">{part.label}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {ended && (
        <div className="rounded-xl border border-gray-200 p-5 text-center space-y-4">
          <p className="text-gray-600">This pre-sale has ended.</p>
          {release.externalUrl && (
            <a
              href={release.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 w-full px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-colors"
            >
              <ExternalLink className="w-4 h-4" /> {externalLabel(release.externalUrl)}
            </a>
          )}
        </div>
      )}

      {!ended && !unlocked && phase === "waiting" && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-5 text-center">
          <Loader2 className="w-7 h-7 text-blue-600 animate-spin mx-auto mb-3" />
          <p className="font-bold text-gray-900">Check your phone</p>
          <p className="text-sm text-gray-600 mt-1">
            Approve the MoMo payment of {rwf(release.priceRwf)} with your PIN. This page unlocks by itself.
          </p>
        </div>
      )}

      {!ended && !unlocked && phase !== "waiting" && (
        <form onSubmit={showRestore ? restore : pay} className="rounded-xl border border-gray-200 p-5 space-y-3">
          <label className="block text-sm font-bold text-gray-700" htmlFor="d2f-msisdn">
            {showRestore ? "Phone number you paid with" : "MTN MoMo number"}
          </label>
          <div className="relative">
            <Smartphone className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="d2f-msisdn"
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              required
              value={msisdn}
              onChange={(e) => setMsisdn(e.target.value)}
              placeholder="078XXXXXXX"
              className="w-full pl-9 pr-3 py-3 rounded-xl border border-gray-300 focus:border-blue-500 outline-none"
            />
          </div>
          {showRestore && (
            <input
              type="text"
              required
              value={restoreCode}
              onChange={(e) => setRestoreCode(e.target.value.toUpperCase())}
              placeholder="Receipt code (8 characters)"
              maxLength={8}
              className="w-full px-3 py-3 rounded-xl border border-gray-300 focus:border-blue-500 outline-none font-mono uppercase"
            />
          )}
          {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={phase === "sending"}
            className="w-full px-6 py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {phase === "sending" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
            {showRestore ? "Restore my access" : `Unlock Full ${isVideo ? "Video" : "Song"} - ${rwf(release.priceRwf)}`}
          </button>
          <button
            type="button"
            onClick={() => {
              setShowRestore(!showRestore);
              setError("");
            }}
            className="w-full text-sm font-semibold text-gray-500 hover:text-blue-600"
          >
            {showRestore ? "Back to payment" : "I already paid"}
          </button>
          {!showRestore && (
            <p className="text-xs text-gray-400 text-center">
              You get a MoMo prompt on your phone. Streaming only, no download. Access ends when the pre-sale ends.
            </p>
          )}
        </form>
      )}

      {artist.bio && (
        <div className="border-t border-gray-100 pt-5">
          <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">About {artist.stageName}</p>
          <p className="text-gray-600 whitespace-pre-line break-words">{artist.bio}</p>
        </div>
      )}

      <button
        type="button"
        onClick={copyLink}
        className="w-full px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl transition-colors flex items-center justify-center gap-2"
      >
        {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
        {copied ? "Link copied" : "Copy link to share"}
      </button>
    </div>
  );
}
