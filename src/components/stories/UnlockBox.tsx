"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Loader2, Lock, Smartphone } from "lucide-react";
import { storiesFetch, storyReceiptKey, storyTokenKey, StoriesError, type Story } from "@/lib/stories";
import { rwf } from "@/lib/d2f";

// MoMo unlock widget shared by the story page and the reader paywall.
// On success it stores the access token + receipt and calls onUnlocked.
export function UnlockBox({ story, onUnlocked, compact }: { story: Story; onUnlocked?: (token: string) => void; compact?: boolean }) {
  const [msisdn, setMsisdn] = useState("");
  const [phase, setPhase] = useState<"idle" | "waiting" | "done">("idle");
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState("");
  const [redeemCode, setRedeemCode] = useState("");
  const [showRedeem, setShowRedeem] = useState(false);
  const poll = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => { if (poll.current) clearInterval(poll.current); }, []);

  const finish = (accessToken: string, receiptCode: string) => {
    localStorage.setItem(storyTokenKey(story.id), accessToken);
    localStorage.setItem(storyReceiptKey(story.id), receiptCode);
    setReceipt(receiptCode);
    setPhase("done");
    onUnlocked?.(accessToken);
  };

  const pay = async () => {
    setError("");
    setPhase("waiting");
    try {
      const res = await storiesFetch<{ referenceId: string }>(`/public/stories/${story.id}/pay`, {
        method: "POST",
        body: { msisdn },
      });
      const ref = res.referenceId;
      let attempts = 0;
      poll.current = setInterval(async () => {
        attempts += 1;
        try {
          const st = await storiesFetch<{ status: string; accessToken?: string; receiptCode?: string }>(`/public/payments/${ref}`);
          if (st.status === "SUCCESS" && st.accessToken) {
            if (poll.current) clearInterval(poll.current);
            finish(st.accessToken, st.receiptCode || "");
          } else if (st.status === "FAILED" || attempts > 60) {
            if (poll.current) clearInterval(poll.current);
            setPhase("idle");
            setError(st.status === "FAILED" ? "Payment failed or was cancelled. Try again." : "Timed out waiting for payment. If you paid, use your receipt code below.");
          }
        } catch { /* keep polling */ }
      }, 3000);
    } catch (e) {
      setPhase("idle");
      setError(e instanceof StoriesError ? e.message : "Payment request failed. Try again.");
    }
  };

  const redeem = async () => {
    setError("");
    try {
      const res = await storiesFetch<{ accessToken: string; receiptCode: string; storySlug: string }>("/public/redeem", {
        method: "POST",
        body: { receiptCode: redeemCode },
      });
      finish(res.accessToken, res.receiptCode);
    } catch (e) {
      setError(e instanceof StoriesError ? e.message : "Could not verify that code.");
    }
  };

  if (phase === "done") {
    return (
      <div className={`rounded-2xl bg-emerald-50 border border-emerald-200 p-4 ${compact ? "" : "mt-3"}`}>
        <p className="flex items-center gap-2 text-emerald-800 font-semibold text-sm">
          <CheckCircle2 className="w-5 h-5" /> Unlocked. Enjoy the whole story!
        </p>
        {receipt && (
          <p className="mt-2 text-xs text-emerald-900">
            Receipt code: <span className="font-mono font-bold text-sm tracking-widest">{receipt}</span> — keep it to open this on another phone.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className={compact ? "" : "mt-3"}>
      {phase === "waiting" ? (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-center">
          <Loader2 className="w-6 h-6 animate-spin text-amber-600 mx-auto" />
          <p className="mt-2 text-sm font-semibold text-amber-800">Check your phone and approve the MoMo payment…</p>
          <p className="text-xs text-amber-700 mt-1">Waiting for confirmation — keep this page open.</p>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Smartphone className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                value={msisdn}
                onChange={(e) => setMsisdn(e.target.value)}
                inputMode="tel"
                placeholder="MoMo number e.g. 0788123456"
                className="w-full rounded-xl border border-gray-300 pl-9 pr-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <button
              onClick={pay}
              className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold px-4 py-2.5 flex items-center gap-1.5 whitespace-nowrap"
            >
              <Lock className="w-4 h-4" /> Unlock {rwf(story.priceRwf)}
            </button>
          </div>
          <button onClick={() => setShowRedeem(!showRedeem)} className="text-xs text-emerald-700 underline underline-offset-2">
            I already paid — enter receipt code
          </button>
          {showRedeem && (
            <div className="flex gap-2">
              <input
                value={redeemCode}
                onChange={(e) => setRedeemCode(e.target.value.toUpperCase())}
                maxLength={8}
                placeholder="8-digit code"
                className="flex-1 rounded-xl border border-gray-300 px-3 py-2 text-sm font-mono tracking-widest uppercase focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button onClick={redeem} className="rounded-xl border border-emerald-600 text-emerald-700 text-sm font-semibold px-4 py-2">Verify</button>
            </div>
          )}
        </div>
      )}
      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  );
}

