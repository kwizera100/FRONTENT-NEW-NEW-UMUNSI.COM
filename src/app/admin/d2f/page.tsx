"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Banknote,
  Check,
  Coins,
  Loader2,
  Music,
  RefreshCcw,
  ShieldCheck,
  User,
  Wallet,
  XCircle,
} from "lucide-react";
import { ADMIN_TOKEN_KEY, D2fError, d2fFetch, formatDateTime, rwf, type D2fArtist, type D2fRelease } from "@/lib/d2f";
import { ArtistProfileForm, ReleaseForm, inputClass, labelClass, secondaryButton } from "@/components/music/D2fForms";

type Tab = "artists" | "upload" | "sales" | "withdrawals";

interface OverviewData {
  artistPercent: number;
  totals: { unlocks: number; gross: number; platform: number; artists: number; pendingWithdrawals: number; paidOut: number };
  artists: D2fArtist[];
  releases: D2fRelease[];
  sales: { id: string; title: string; artistName: string; phone: string; amount: number; artistShare: number; platformShare: number; paidAt: string }[];
  withdrawals: {
    id: string;
    artistName: string;
    phone: string;
    accountName: string;
    amount: number;
    status: string;
    note: string;
    requestedAt: string;
    resolvedAt: string | null;
  }[];
}

const card = "bg-white rounded-xl border border-gray-200 p-4";

export default function AdminD2fPage() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [data, setData] = useState<OverviewData | null>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<Tab>("artists");
  const [uploadArtistId, setUploadArtistId] = useState("");
  const [showCreateArtist, setShowCreateArtist] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [note, setNote] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");

  const load = useCallback(async (authToken: string) => {
    try {
      setData(await d2fFetch<OverviewData>("/admin/overview", { token: authToken }));
      setError("");
    } catch (err) {
      if (err instanceof D2fError && (err.status === 401 || err.status === 403)) {
        router.replace("/admin/login");
        return;
      }
      setError(err instanceof Error ? err.message : "Could not load D2F data");
    }
  }, [router]);

  useEffect(() => {
    const stored = localStorage.getItem(ADMIN_TOKEN_KEY);
    const user = JSON.parse(localStorage.getItem("umunsi_admin_user") || "{}");
    if (!stored || user.role !== "ADMIN") {
      router.replace("/admin");
      return;
    }
    setToken(stored);
    load(stored);
  }, [load, router]);

  const act = async (id: string, fn: () => Promise<void>) => {
    if (!token) return;
    setBusyId(id);
    setMessage("");
    try {
      await fn();
      await load(token);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Action failed");
    } finally {
      setBusyId("");
    }
  };

  const setArtistStatus = (artistId: string, status: "APPROVED" | "SUSPENDED") =>
    act(artistId + status, () => d2fFetch(`/admin/artists/${artistId}`, { method: "PUT", token, body: { status } }).then(() => undefined));

  const resetPin = (artistId: string) =>
    act(artistId + "pin", () => d2fFetch(`/admin/artists/${artistId}`, { method: "PUT", token, body: { resetPin: true } }).then(() => undefined));

  const resolveWithdrawal = (id: string, status: "PAID" | "REJECTED") =>
    act(id + status, () =>
      d2fFetch(`/admin/withdrawals/${id}`, { method: "PUT", token, body: { status, note: note[id] || "" } }).then(() => undefined)
    );

  const uploadArtist = data?.artists.find((a) => a.id === uploadArtistId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Music className="w-6 h-6 text-blue-600" /> Music Pre-Sales (D2F)
          </h1>
          <p className="text-sm text-gray-500 mt-1">Artists keep {data?.artistPercent ?? 70}%, Umunsi keeps {100 - (data?.artistPercent ?? 70)}%.</p>
        </div>
        <button onClick={() => token && load(token)} className={secondaryButton} title="Refresh">
          <RefreshCcw className="w-4 h-4" />
        </button>
      </div>

      {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
      {!data && !error && (
        <div className="py-20 text-center">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin mx-auto" />
        </div>
      )}

      {data && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: "Unlocks", value: String(data.totals.unlocks), icon: Coins },
              { label: "Gross sales", value: rwf(data.totals.gross), icon: Coins },
              { label: "Umunsi 30%", value: rwf(data.totals.platform), icon: Banknote },
              { label: "Artists 70%", value: rwf(data.totals.artists), icon: User },
              { label: "Pending payouts", value: rwf(data.totals.pendingWithdrawals), icon: Wallet },
              { label: "Paid out", value: rwf(data.totals.paidOut), icon: Check },
            ].map((item) => (
              <div key={item.label} className={card}>
                <item.icon className="w-4 h-4 text-blue-600 mb-2" />
                <p className="text-xs font-bold uppercase tracking-wider text-gray-400">{item.label}</p>
                <p className="text-base font-bold text-gray-900 mt-1 break-all">{item.value}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                { key: "artists", label: `Artists (${data.artists.length})` },
                { key: "upload", label: "Upload for artist" },
                { key: "sales", label: `Sales (${data.sales.length})` },
                { key: "withdrawals", label: `Withdrawals (${data.withdrawals.filter((w) => w.status === "PENDING").length} pending)` },
              ] as const
            ).map((item) => (
              <button
                key={item.key}
                onClick={() => setTab(item.key)}
                className={`px-4 py-2.5 rounded-xl font-bold text-sm transition-colors ${
                  tab === item.key ? "bg-blue-600 text-white" : "bg-white border border-gray-200 text-gray-600 hover:border-gray-300"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          {message && <p className="text-sm font-semibold text-red-600">{message}</p>}

          {tab === "artists" && (
            <div className="space-y-4">
              <button onClick={() => setShowCreateArtist(!showCreateArtist)} className={secondaryButton}>
                {showCreateArtist ? "Close" : "+ New artist profile"}
              </button>
              {showCreateArtist && token && (
                <div className={`${card} max-w-lg`}>
                  <ArtistProfileForm
                    token={token}
                    endpoint="/admin/artists"
                    withEmail
                    submitLabel="Create artist (approved)"
                    onSaved={() => {
                      setShowCreateArtist(false);
                      load(token);
                    }}
                  />
                </div>
              )}

              {data.artists.map((artist) => (
                <div key={artist.id} className={`${card} flex gap-4`}>
                  {artist.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={artist.photoUrl} alt="" className="w-14 h-14 rounded-full object-cover object-top shrink-0" />
                  ) : (
                    <div className="w-14 h-14 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
                      <User className="w-6 h-6 text-gray-400" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold text-gray-900">{artist.stageName}</p>
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                          artist.status === "APPROVED"
                            ? "bg-green-100 text-green-700"
                            : artist.status === "SUSPENDED"
                              ? "bg-red-100 text-red-700"
                              : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {artist.status}
                      </span>
                      {artist.hasPin && <ShieldCheck className="w-4 h-4 text-green-600" />}
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      {artist.email || "no login linked"} - /music/{artist.slug} - {artist.unlocks || 0} unlocks - net {rwf(artist.net || 0)}
                    </p>
                    <div className="flex flex-wrap gap-2 mt-3">
                      {artist.status !== "APPROVED" && (
                        <button
                          onClick={() => setArtistStatus(artist.id, "APPROVED")}
                          disabled={Boolean(busyId)}
                          className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-xs font-bold rounded-lg disabled:opacity-60"
                        >
                          Approve
                        </button>
                      )}
                      {artist.status !== "SUSPENDED" && (
                        <button
                          onClick={() => setArtistStatus(artist.id, "SUSPENDED")}
                          disabled={Boolean(busyId)}
                          className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg disabled:opacity-60"
                        >
                          Suspend
                        </button>
                      )}
                      <button
                        onClick={() => resetPin(artist.id)}
                        disabled={Boolean(busyId)}
                        className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-lg disabled:opacity-60"
                      >
                        Reset PIN
                      </button>
                      {busyId.startsWith(artist.id) && <Loader2 className="w-4 h-4 animate-spin text-blue-600" />}
                    </div>
                  </div>
                </div>
              ))}
              {data.artists.length === 0 && <p className="text-sm text-gray-400">No artists yet.</p>}
            </div>
          )}

          {tab === "upload" && (
            <div className={`${card} max-w-lg`}>
              <h2 className="text-lg font-bold mb-1">Upload on behalf of an artist</h2>
              <p className="text-sm text-gray-500 mb-4">
                For artists who send you files on WhatsApp. First create their profile in the Artists tab, then upload here.
              </p>
              <label className={labelClass} htmlFor="d2f-pick-artist">Artist</label>
              <select id="d2f-pick-artist" className={`${inputClass} mb-6`} value={uploadArtistId} onChange={(e) => setUploadArtistId(e.target.value)}>
                <option value="">Choose an artist...</option>
                {data.artists
                  .filter((a) => a.status === "APPROVED")
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.stageName}
                    </option>
                  ))}
              </select>
              {uploadArtist && token && (
                <ReleaseForm token={token} endpoint={`/admin/artists/${uploadArtist.id}/releases`} onCreated={() => load(token)} />
              )}
            </div>
          )}

          {tab === "sales" && (
            <div className={card}>
              {data.sales.length === 0 && <p className="text-sm text-gray-400">No sales yet.</p>}
              {data.sales.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs font-bold uppercase text-gray-400 border-b border-gray-100">
                        <th className="py-2 pr-4">Release</th>
                        <th className="py-2 pr-4">Artist</th>
                        <th className="py-2 pr-4">Phone</th>
                        <th className="py-2 pr-4">Paid</th>
                        <th className="py-2 pr-4">Artist 70%</th>
                        <th className="py-2">Umunsi 30%</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.sales.map((s) => (
                        <tr key={s.id} className="border-b border-gray-50">
                          <td className="py-2 pr-4 font-semibold">{s.title}</td>
                          <td className="py-2 pr-4">{s.artistName}</td>
                          <td className="py-2 pr-4 font-mono">{s.phone}</td>
                          <td className="py-2 pr-4">{rwf(s.amount)}</td>
                          <td className="py-2 pr-4">{rwf(s.artistShare)}</td>
                          <td className="py-2">{rwf(s.platformShare)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {tab === "withdrawals" && (
            <div className="space-y-3">
              {data.withdrawals.length === 0 && <p className="text-sm text-gray-400">No withdrawal requests.</p>}
              {data.withdrawals.map((w) => (
                <div key={w.id} className={card}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-bold text-gray-900">
                        {w.artistName} - {rwf(w.amount)}
                      </p>
                      <p className="text-xs text-gray-500 mt-1 font-mono">
                        {w.phone} ({w.accountName})
                      </p>
                      <p className="text-xs text-gray-400 mt-1">Requested {formatDateTime(w.requestedAt)}</p>
                      {w.note && <p className="text-xs text-gray-500 mt-1">Note: {w.note}</p>}
                    </div>
                    <span
                      className={`text-[11px] font-bold px-2 py-1 rounded-full ${
                        w.status === "PAID" ? "bg-green-100 text-green-700" : w.status === "REJECTED" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {w.status}
                    </span>
                  </div>
                  {w.status === "PENDING" && (
                    <div className="flex flex-wrap items-center gap-2 mt-3">
                      <input
                        className={`${inputClass} max-w-[240px] !py-2`}
                        placeholder="Note (optional)"
                        value={note[w.id] || ""}
                        onChange={(e) => setNote({ ...note, [w.id]: e.target.value })}
                      />
                      <button
                        onClick={() => resolveWithdrawal(w.id, "PAID")}
                        disabled={Boolean(busyId)}
                        className="px-3 py-2 bg-green-600 hover:bg-green-700 text-white text-xs font-bold rounded-lg disabled:opacity-60 flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" /> Mark as Paid
                      </button>
                      <button
                        onClick={() => resolveWithdrawal(w.id, "REJECTED")}
                        disabled={Boolean(busyId)}
                        className="px-3 py-2 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold rounded-lg disabled:opacity-60 flex items-center gap-1"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
