"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Banknote,
  Clock,
  Coins,
  ExternalLink,
  LayoutDashboard,
  Loader2,
  LogOut,
  Music,
  ShieldCheck,
  Smartphone,
  User,
  Wallet,
} from "lucide-react";
import { ARTIST_TOKEN_KEY, D2fError, d2fFetch, formatDateTime, rwf, type D2fArtist, type D2fRelease } from "@/lib/d2f";
import { ArtistProfileForm, CopyButton, ReleaseForm, inputClass, labelClass, primaryButton, secondaryButton } from "@/components/music/D2fForms";

type Tab = "releases" | "upload" | "profile" | "earnings";

interface Sale {
  id: string;
  title: string;
  phone: string;
  amount: number;
  artistShare: number;
  paidAt: string;
}

interface WithdrawalRow {
  id: string;
  phone: string;
  accountName: string;
  amount: number;
  status: string;
  note: string;
  requestedAt: string;
  resolvedAt: string | null;
}

interface MeData {
  artist: D2fArtist | null;
  artistPercent?: number;
  minWithdraw?: number;
  balance?: { unlocks: number; gross: number; commission: number; net: number; pendingWithdrawals: number; paidOut: number; available: number };
  releases?: D2fRelease[];
  sales?: Sale[];
  withdrawals?: WithdrawalRow[];
}

const site = () => window.location.origin;

export default function ArtistDashboardPage() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [data, setData] = useState<MeData | null>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>("releases");
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [wPhone, setWPhone] = useState("");
  const [wName, setWName] = useState("");
  const [wAmount, setWAmount] = useState("");
  const [wPin, setWPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const logout = () => {
    localStorage.removeItem(ARTIST_TOKEN_KEY);
    localStorage.removeItem("umunsi_artist_user");
    router.replace("/artist/login");
  };

  const load = useCallback(async (authToken: string) => {
    try {
      const next = await d2fFetch<MeData>("/me", { token: authToken });
      setData(next);
      setError("");
    } catch (err) {
      if (err instanceof D2fError && err.status === 401) {
        logout();
        return;
      }
      setError(err instanceof Error ? err.message : "Could not load your dashboard");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const stored = localStorage.getItem(ARTIST_TOKEN_KEY);
    if (!stored) {
      router.replace("/artist/login");
      return;
    }
    setToken(stored);
    load(stored);
  }, [load, router]);

  const savePin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setBusy(true);
    setNotice(null);
    try {
      await d2fFetch("/me/pin", { method: "POST", token, body: { pin, confirmPin } });
      setPin("");
      setConfirmPin("");
      setNotice({ ok: true, text: "Security PIN created." });
      load(token);
    } catch (err) {
      setNotice({ ok: false, text: err instanceof Error ? err.message : "Could not save the PIN" });
    } finally {
      setBusy(false);
    }
  };

  const withdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setBusy(true);
    setNotice(null);
    try {
      await d2fFetch("/me/withdraw", {
        method: "POST",
        token,
        body: { msisdn: wPhone, accountName: wName, amount: Number(wAmount), pin: wPin },
      });
      setWAmount("");
      setWPin("");
      setNotice({ ok: true, text: "Withdrawal requested. You will be paid shortly." });
      load(token);
    } catch (err) {
      setNotice({ ok: false, text: err instanceof Error ? err.message : "Withdrawal failed" });
    } finally {
      setBusy(false);
    }
  };

  const artist = data?.artist;
  const balance = data?.balance;
  const releases = data?.releases ?? [];
  const sales = data?.sales ?? [];
  const withdrawals = data?.withdrawals ?? [];

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <header className="bg-white border-b border-gray-200 px-4 py-3 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/umunsi-logo.jpg" alt="Umunsi.com" className="h-9 w-auto" />
          </Link>
          <div className="flex items-center gap-3">
            {artist?.stageName && <span className="hidden sm:block text-sm font-bold text-gray-700">{artist.stageName}</span>}
            <button onClick={logout} className="p-2 rounded-lg hover:bg-gray-100" title="Log out">
              <LogOut className="w-5 h-5 text-gray-600" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6">
        {error && <p className="text-sm font-semibold text-red-600 mb-4">{error}</p>}
        {!data && !error && (
          <div className="py-20 text-center">
            <Loader2 className="w-8 h-8 text-blue-600 animate-spin mx-auto" />
          </div>
        )}

        {data && !artist && token && (
          <div className="bg-white rounded-2xl border border-gray-200 p-6 max-w-lg mx-auto">
            <h1 className="text-xl font-bold mb-1">Create your artist profile</h1>
            <p className="text-sm text-gray-500 mb-6">
              This name, photo and bio appear on your music pages. Umunsi approves profiles before sales can start.
            </p>
            <ArtistProfileForm
              token={token}
              endpoint="/me/profile"
              submitLabel="Save and request approval"
              onSaved={() => load(token)}
            />
          </div>
        )}

        {artist?.status === "PENDING" && (
          <div className="bg-white rounded-2xl border border-amber-200 p-8 max-w-lg mx-auto text-center">
            <Clock className="w-12 h-12 text-amber-500 mx-auto mb-4" />
            <h1 className="text-xl font-bold">Waiting for approval</h1>
            <p className="text-sm text-gray-500 mt-2">
              Your artist profile <span className="font-bold">{artist.stageName}</span> was sent to Umunsi. You can upload music as soon
              as it is approved.
            </p>
          </div>
        )}

        {artist?.status === "SUSPENDED" && (
          <div className="bg-white rounded-2xl border border-red-200 p-8 max-w-lg mx-auto text-center">
            <h1 className="text-xl font-bold text-red-700">Account suspended</h1>
            <p className="text-sm text-gray-500 mt-2">Contact Umunsi support for help with your artist account.</p>
          </div>
        )}

        {artist?.status === "APPROVED" && token && (
          <>
            <div className="flex flex-wrap gap-2 mb-6">
              {(
                [
                  { key: "releases", label: "My releases", icon: LayoutDashboard },
                  { key: "upload", label: "New release", icon: Music },
                  { key: "earnings", label: "Earnings", icon: Coins },
                  { key: "profile", label: "Profile", icon: User },
                ] as const
              ).map((item) => (
                <button
                  key={item.key}
                  onClick={() => setTab(item.key)}
                  className={`px-4 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 transition-colors ${
                    tab === item.key ? "bg-blue-600 text-white" : "bg-white border border-gray-200 text-gray-600 hover:border-gray-300"
                  }`}
                >
                  <item.icon className="w-4 h-4" />
                  {item.label}
                </button>
              ))}
            </div>

            {tab === "releases" && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label: "Unlocks", value: String(balance?.unlocks ?? 0) },
                    { label: "Gross sales", value: rwf(balance?.gross ?? 0) },
                    { label: "Your 70%", value: rwf(balance?.net ?? 0) },
                    { label: "Available", value: rwf(balance?.available ?? 0) },
                  ].map((card) => (
                    <div key={card.label} className="bg-white rounded-xl border border-gray-200 p-4">
                      <p className="text-xs font-bold uppercase tracking-wider text-gray-400">{card.label}</p>
                      <p className="text-lg font-bold text-gray-900 mt-1 break-all">{card.value}</p>
                    </div>
                  ))}
                </div>

                {(releases || []).length === 0 && (
                  <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center">
                    <Music className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                    <p className="font-bold text-gray-700">No releases yet</p>
                    <p className="text-sm text-gray-500 mt-1">Upload your first song or video to get a link to share with fans.</p>
                    <button onClick={() => setTab("upload")} className={`${primaryButton} mt-4 mx-auto`}>
                      New release
                    </button>
                  </div>
                )}

                {(releases || []).map((release) => (
                  <div key={release.id} className="bg-white rounded-xl border border-gray-200 p-4 flex gap-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={release.coverUrl} alt="" className="w-16 h-16 rounded-lg object-cover object-top shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-bold text-gray-900 break-words">{release.title}</p>
                        <span
                          className={`text-[11px] font-bold px-2 py-1 rounded-full shrink-0 ${
                            release.available
                              ? "bg-green-100 text-green-700"
                              : release.status === "REMOVED"
                                ? "bg-red-100 text-red-700"
                                : "bg-gray-100 text-gray-500"
                          }`}
                        >
                          {release.available ? "ON SALE" : release.status === "REMOVED" ? "REMOVED" : "ENDED"}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        {release.mediaType === "VIDEO" ? "Video" : "Audio"} - {rwf(release.priceRwf)} - ends{" "}
                        {formatDateTime(release.presaleEndsAt)}
                      </p>
                      <p className="text-xs text-gray-500">
                        {release.unlocks || 0} unlocks - {rwf(release.gross || 0)} sold
                      </p>
                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        <CopyButton text={`${site()}${release.path}`} />
                        <a
                          href={release.path}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`${secondaryButton} inline-flex items-center gap-1.5`}
                        >
                          <ExternalLink className="w-3.5 h-3.5" /> Open page
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {tab === "upload" && (
              <div className="bg-white rounded-2xl border border-gray-200 p-6 max-w-lg mx-auto">
                <h1 className="text-xl font-bold mb-6">New release</h1>
                <ReleaseForm token={token} endpoint="/me/releases" onCreated={() => load(token)} />
              </div>
            )}

            {tab === "profile" && (
              <div className="bg-white rounded-2xl border border-gray-200 p-6 max-w-lg mx-auto">
                <h1 className="text-xl font-bold mb-6">Artist profile</h1>
                <ArtistProfileForm
                  token={token}
                  endpoint="/me/profile"
                  initial={{ stageName: artist.stageName, bio: artist.bio, photoUrl: artist.photoUrl }}
                  submitLabel="Save profile"
                  onSaved={() => load(token)}
                />
              </div>
            )}

            {tab === "earnings" && (
              <div className="space-y-6">
                {!artist.hasPin && (
                  <div className="bg-white rounded-2xl border border-blue-200 p-6 max-w-lg">
                    <h2 className="text-lg font-bold flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-blue-600" /> Create your Security PIN
                    </h2>
                    <p className="text-sm text-gray-500 mt-1 mb-4">
                      A 4-digit PIN is required before you can withdraw. It is stored securely and cannot be read back.
                    </p>
                    <form onSubmit={savePin} className="grid grid-cols-2 gap-3">
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        value={pin}
                        onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                        placeholder="PIN"
                        className={inputClass}
                        required
                      />
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        value={confirmPin}
                        onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                        placeholder="Confirm PIN"
                        className={inputClass}
                        required
                      />
                      <button type="submit" disabled={busy} className={`${secondaryButton} col-span-2`}>
                        {busy ? "Saving..." : "Save PIN"}
                      </button>
                    </form>
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white rounded-2xl border border-gray-200 p-6">
                    <h2 className="text-lg font-bold flex items-center gap-2 mb-4">
                      <Wallet className="w-5 h-5 text-blue-600" /> Withdraw to MoMo
                    </h2>
                    <div className="rounded-xl bg-gray-50 p-4 mb-4 grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-xs font-bold uppercase text-gray-400">Your 70% earnings</p>
                        <p className="font-bold">{rwf(balance?.net ?? 0)}</p>
                      </div>
                      <div>
                        <p className="text-xs font-bold uppercase text-gray-400">Available</p>
                        <p className="font-bold text-green-700">{rwf(balance?.available ?? 0)}</p>
                      </div>
                    </div>
                    <form onSubmit={withdraw} className="space-y-4">
                      <div>
                        <label className={labelClass} htmlFor="d2f-w-phone">MoMo number</label>
                        <div className="relative">
                          <Smartphone className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            id="d2f-w-phone"
                            type="tel"
                            className={`${inputClass} pl-9`}
                            value={wPhone}
                            onChange={(e) => setWPhone(e.target.value)}
                            placeholder="078XXXXXXX"
                            required
                          />
                        </div>
                      </div>
                      <div>
                        <label className={labelClass} htmlFor="d2f-w-name">Registered account name</label>
                        <input
                          id="d2f-w-name"
                          className={inputClass}
                          value={wName}
                          onChange={(e) => setWName(e.target.value)}
                          placeholder="Name on the MoMo account"
                          required
                        />
                      </div>
                      <div>
                        <label className={labelClass} htmlFor="d2f-w-amount">Amount (RWF)</label>
                        <input
                          id="d2f-w-amount"
                          type="number"
                          min={data?.minWithdraw ?? 1000}
                          max={balance?.available ?? 0}
                          step={1}
                          className={inputClass}
                          value={wAmount}
                          onChange={(e) => setWAmount(e.target.value)}
                          required
                        />
                      </div>
                      <div>
                        <label className={labelClass} htmlFor="d2f-w-pin">Security PIN</label>
                        <input
                          id="d2f-w-pin"
                          type="password"
                          inputMode="numeric"
                          maxLength={4}
                          className={inputClass}
                          value={wPin}
                          onChange={(e) => setWPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                          required
                        />
                      </div>
                      <button type="submit" disabled={busy || !artist.hasPin} className={primaryButton}>
                        {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                        <Banknote className="w-4 h-4" /> Withdraw to MoMo
                      </button>
                    </form>
                    {notice && <p className={`text-sm font-semibold mt-3 ${notice.ok ? "text-green-700" : "text-red-600"}`}>{notice.text}</p>}
                  </div>

                  <div className="space-y-4">
                    <div className="bg-white rounded-2xl border border-gray-200 p-6">
                      <h3 className="font-bold mb-3">Sales</h3>
                      {(sales || []).length === 0 && <p className="text-sm text-gray-400">No sales yet.</p>}
                      <div className="space-y-2 max-h-80 overflow-y-auto">
                        {(sales || []).map((sale) => (
                          <div key={sale.id} className="flex items-center justify-between text-sm border-b border-gray-100 pb-2">
                            <div className="min-w-0">
                              <p className="font-semibold truncate">{sale.title}</p>
                              <p className="text-xs text-gray-400">
                                {sale.phone} - {formatDateTime(sale.paidAt)}
                              </p>
                            </div>
                            <p className="font-bold shrink-0 ml-3">{rwf(sale.artistShare)}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="bg-white rounded-2xl border border-gray-200 p-6">
                      <h3 className="font-bold mb-3">Withdrawals</h3>
                      {(withdrawals || []).length === 0 && <p className="text-sm text-gray-400">No withdrawals yet.</p>}
                      <div className="space-y-2">
                        {(withdrawals || []).map((w) => (
                          <div key={w.id} className="flex items-center justify-between text-sm border-b border-gray-100 pb-2">
                            <div className="min-w-0">
                              <p className="font-semibold">{rwf(w.amount)}</p>
                              <p className="text-xs text-gray-400">
                                {formatDateTime(w.requestedAt)} - {w.phone}
                              </p>
                            </div>
                            <span
                              className={`text-[11px] font-bold px-2 py-1 rounded-full shrink-0 ${
                                w.status === "PAID"
                                  ? "bg-green-100 text-green-700"
                                  : w.status === "REJECTED"
                                    ? "bg-red-100 text-red-700"
                                    : "bg-amber-100 text-amber-700"
                              }`}
                            >
                              {w.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
