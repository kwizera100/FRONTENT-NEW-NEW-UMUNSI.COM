"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Banknote,
  BookOpen,
  Camera,
  Check,
  ImagePlus,
  KeyRound,
  Loader2,
  LogOut,
  Plus,
  RefreshCcw,
  Trash2,
  User,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { D2fError, d2fUpload, rwf, formatDateTime } from "@/lib/d2f";
import { storiesFetch, type Story, type StoryEpisode } from "@/lib/stories";
import { inputClass, labelClass, secondaryButton } from "@/components/music/D2fForms";

const TOKEN_KEY = "umunsi_writer_token";
const USER_KEY = "umunsi_writer_user";

interface Buyer { id: string; phone: string; amount: number; paidAt: string }
interface Sale { id: string; story: string; phone: string; amount: number; paidAt: string }
interface WriterProfile { id?: string; firstName?: string; lastName?: string; username?: string; email?: string; avatar?: string; bio?: string }

export default function WriterStoriesPage() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [stories, setStories] = useState<Story[]>([]);
  const [selected, setSelected] = useState<Story | null>(null);
  const [episodes, setEpisodes] = useState<StoryEpisode[]>([]);
  const [buyers, setBuyers] = useState<Buyer[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [balance, setBalance] = useState<{ unlocks: number; gross: number; commission: number; net: number; pendingWithdrawals: number; paidOut: number; available: number } | null>(null);
  const [withdrawals, setWithdrawals] = useState<{ id: string; phone: string; accountName: string; amount: number; status: string; note: string; requestedAt: string }[]>([]);
  const [wdOpen, setWdOpen] = useState(false);
  const [wd, setWd] = useState({ msisdn: "", accountName: "", amount: "" });
  const [wdStage, setWdStage] = useState<"form" | "code" | "confirm">("form");
  const [wdCode, setWdCode] = useState("");
  const [wdSentTo, setWdSentTo] = useState("");
  const [profile, setProfile] = useState<WriterProfile | null>(null);
  const [editProfile, setEditProfile] = useState(false);
  const [profileEdit, setProfileEdit] = useState({ firstName: "", bio: "", password: "", newPassword: "" });
  const avatarRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [coverPct, setCoverPct] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({ title: "", writer: "Michou", place: "", description: "", priceRwf: "500", coverImage: "", storyBody: "", bodyEp: 1, firstFree: false, epCount: 2, category: "URUKUNDO", published: true, storyType: "EPISODES" as "EPISODES" | "FULL" });
  const [epForm, setEpForm] = useState({ title: "", body: "", isFree: false, position: "" });
  const [editingEp, setEditingEp] = useState<string | null>(null);
  const [epEdit, setEpEdit] = useState({ title: "", body: "", isFree: false });
  const [editingStory, setEditingStory] = useState(false);
  const [storyEdit, setStoryEdit] = useState({ title: "", writer: "", place: "", description: "", priceRwf: "", coverImage: "", category: "URUKUNDO", storyType: "EPISODES" as "EPISODES" | "FULL" });
  const editCoverRef = useRef<HTMLInputElement>(null);
  const editPanelRef = useRef<HTMLDivElement>(null);
  const [editCoverPct, setEditCoverPct] = useState<number | null>(null);

  const load = useCallback(async (t: string) => {
    const d = await storiesFetch<{ stories: Story[] }>("/writer", { token: t });
    setStories(d.stories || []);
  }, []);

  const loadEpisodes = useCallback(async (t: string, storyId: string) => {
    const d = await storiesFetch<{ episodes: StoryEpisode[] }>(`/writer/${storyId}/episodes`, { token: t });
    setEpisodes(d.episodes || []);
  }, []);

  const loadBuyers = useCallback(async (t: string, storyId: string) => {
    const d = await storiesFetch<{ buyers: Buyer[] }>(`/writer/${storyId}/purchases`, { token: t });
    setBuyers(d.buyers || []);
  }, []);

  const loadSales = useCallback(async (t: string) => {
    const d = await storiesFetch<{ sales: Sale[] }>(`/writer/sales`, { token: t });
    setSales(d.sales || []);
  }, []);

  const loadBalance = useCallback(async (t: string) => {
    const d = await storiesFetch<{ balance: NonNullable<typeof balance>; withdrawals: typeof withdrawals }>("/writer/balance", { token: t });
    setBalance(d.balance || null);
    setWithdrawals(d.withdrawals || []);
  }, []);

  const loadProfile = useCallback(async (t: string) => {
    const res = await fetch("/api/auth/profile", { headers: { Authorization: `Bearer ${t}` } });
    const d = await res.json();
    const u: WriterProfile = d.user || d.data || d;
    setProfile(u);
    setProfileEdit((f) => ({ ...f, firstName: u.firstName || "", bio: u.bio || "" }));
  }, []);

  useEffect(() => {
    const stored = localStorage.getItem(TOKEN_KEY);
    if (!stored) { router.push("/writer/login"); return; }
    setToken(stored);
    load(stored).catch(() => router.push("/writer/login"));
    loadSales(stored).catch(() => {});
    loadBalance(stored).catch(() => {});
    loadProfile(stored).catch(() => {});
  }, [router, load, loadSales, loadBalance, loadProfile]);

  const say = (m: string) => { setMsg(m); setError(""); setTimeout(() => setMsg(""), 4000); };
  const fail = (e: unknown) => setError(e instanceof D2fError || e instanceof Error ? e.message : "Failed");

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    router.push("/writer/login");
  };

  const uploadCover = async (file: File) => {
    setCoverPct(0);
    try {
      const res = await d2fUpload(file, "image", token, setCoverPct);
      if (res.url) setForm((f) => ({ ...f, coverImage: res.url! }));
    } catch (e) { fail(e); } finally { setCoverPct(null); }
  };

  const createStory = async () => {
    setBusy(true);
    try {
      const d = await storiesFetch<{ story: Story }>("/writer", {
        method: "POST",
        token,
        body: { ...form, priceRwf: parseInt(form.priceRwf, 10) || 0 },
      });
      const total = form.storyType === "FULL" ? 1 : Math.min(10, Math.max(1, form.epCount || 1));
      for (let i = 1; i <= total; i += 1) {
        const bodyPos = form.storyType === "FULL" ? 1 : Math.min(Math.max(1, form.bodyEp || 1), total);
        await storiesFetch(`/writer/${d.story.id}/episodes`, {
          method: "POST",
          token,
          body: i === bodyPos
            ? { title: form.storyType === "FULL" ? "Full story" : `Episode ${i}`, body: form.storyBody, isFree: form.firstFree }
            : { title: `Episode ${i}`, body: "", isFree: false },
        });
      }
      const fresh = await storiesFetch<{ stories: Story[] }>("/writer", { token });
      setStories(fresh.stories || []);
      setForm({ title: "", writer: "Michou", place: "", description: "", priceRwf: "500", coverImage: "", storyBody: "", bodyEp: 1, firstFree: false, epCount: 2, category: "URUKUNDO", published: true, storyType: "EPISODES" });
      setSelected(d.story);
      await loadEpisodes(token, d.story.id);
      await loadBuyers(token, d.story.id);
      say(`Story published: /stories/${d.story.slug}`);
    } catch (e) { fail(e); } finally { setBusy(false); }
  };

  const updateStory = async (storyId: string, patch: Record<string, unknown>) => {
    try {
      const d = await storiesFetch<{ story: Story }>(`/writer/${storyId}`, { method: "PUT", token, body: patch });
      setStories((s) => s.map((x) => (x.id === d.story.id ? { ...x, ...d.story } : x)));
      if (selected?.id === d.story.id) setSelected(d.story);
      say("Saved");
    } catch (e) { fail(e); }
  };

  const openStoryEdit = (s: Story) => {
    setSelected(s);
    setEditingStory(true);
    setStoryEdit({
      title: s.title,
      writer: s.writer || "",
      place: s.place || "",
      description: s.description || "",
      priceRwf: String(s.priceRwf || 0),
      coverImage: s.coverImage || "",
      category: s.category || "URUKUNDO",
      storyType: (s.episodeCount || 1) > 1 ? "EPISODES" : "FULL",
    });
    loadEpisodes(token, s.id);
    loadBuyers(token, s.id);
    setTimeout(() => editPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  };

  const saveStoryEdit = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      if (storyEdit.storyType === "FULL") {
        const extra = episodes.filter((ep) => ep.position > 1);
        if (extra.length > 0) {
          if (!confirm(`Switch to Full story? Episodes 2–${episodes.length} will be deleted and only the first text will remain.`)) { setBusy(false); return; }
          for (const ep of extra) {
            await storiesFetch(`/writer/episodes/${ep.id}`, { method: "DELETE", token });
          }
          await loadEpisodes(token, selected.id);
        }
        const first = episodes.find((ep) => ep.position === 1);
        if (first && first.title !== "Full story") {
          await storiesFetch(`/writer/episodes/${first.id}`, { method: "PUT", token, body: { title: "Full story" } });
        }
      }
      const { storyType, ...fields } = storyEdit;
      await updateStory(selected.id, { ...fields, priceRwf: parseInt(storyEdit.priceRwf, 10) || 0 });
      await load(token);
      setEditingStory(false);
    } finally { setBusy(false); }
  };

  const uploadEditCover = async (file: File) => {
    setEditCoverPct(0);
    try {
      const res = await d2fUpload(file, "image", token, setEditCoverPct);
      if (res.url) setStoryEdit((f) => ({ ...f, coverImage: res.url! }));
    } catch (e) { fail(e); } finally { setEditCoverPct(null); }
  };

  const deleteStory = async (id: string) => {
    if (!confirm("Delete this story and all its episodes?")) return;
    try {
      await storiesFetch(`/writer/${id}`, { method: "DELETE", token });
      setStories((s) => s.filter((x) => x.id !== id));
      if (selected?.id === id) { setSelected(null); setEpisodes([]); setBuyers([]); }
      say("Story deleted");
    } catch (e) { fail(e); }
  };

  const addEpisode = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      const payload: Record<string, unknown> = { title: epForm.title, body: epForm.body, isFree: epForm.isFree };
      const pos = parseInt(epForm.position, 10);
      if (Number.isInteger(pos)) payload.position = pos;
      await storiesFetch(`/writer/${selected.id}/episodes`, { method: "POST", token, body: payload });
      setEpForm({ title: "", body: "", isFree: false, position: "" });
      await loadEpisodes(token, selected.id);
      await load(token);
      say("Episode added");
    } catch (e) { fail(e); } finally { setBusy(false); }
  };

  const saveEpisode = async (id: string) => {
    try {
      await storiesFetch(`/writer/episodes/${id}`, { method: "PUT", token, body: epEdit });
      setEditingEp(null);
      if (selected) await loadEpisodes(token, selected.id);
      say("Episode saved");
    } catch (e) { fail(e); }
  };

  const deleteEpisode = async (id: string) => {
    if (!confirm("Delete this episode?")) return;
    try {
      await storiesFetch(`/writer/episodes/${id}`, { method: "DELETE", token });
      if (selected) await loadEpisodes(token, selected.id);
    } catch (e) { fail(e); }
  };

  const saveProfile = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/auth/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ firstName: profileEdit.firstName.trim() || undefined, bio: profileEdit.bio }),
      });
      const d = await res.json();
      if (!res.ok || d.success === false) throw new Error(d.error || d.message || "Could not save profile");
      if (profileEdit.password && profileEdit.newPassword) {
        const r2 = await fetch("/api/auth/change-password", {
          method: "PUT",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({ currentPassword: profileEdit.password, newPassword: profileEdit.newPassword }),
        });
        const d2 = await r2.json();
        if (!r2.ok || d2.success === false) throw new Error(d2.error || d2.message || "Password change failed");
        setProfileEdit((f) => ({ ...f, password: "", newPassword: "" }));
      }
      await loadProfile(token);
      setEditProfile(false);
      say("Profile saved");
    } catch (e) { fail(e); } finally { setBusy(false); }
  };

  const uploadAvatar = async (file: File) => {
    try {
      const fd = new FormData();
      fd.append("avatar", file);
      const res = await fetch("/api/auth/avatar", { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: fd });
      const d = await res.json();
      if (!res.ok || d.success === false) throw new Error(d.error || "Photo upload failed");
      await loadProfile(token);
      say("Photo updated");
    } catch (e) { fail(e); }
  };

  const requestWithdrawCode = async () => {
    setBusy(true);
    try {
      const d = await storiesFetch<{ sentTo: string }>("/writer/withdraw/code", {
        method: "POST",
        token,
        body: { msisdn: wd.msisdn, accountName: wd.accountName, amount: parseInt(wd.amount, 10) },
      });
      setWdSentTo(d.sentTo || "your email");
      setWdStage("code");
      say(`Code sent to ${d.sentTo}`);
    } catch (e) { fail(e); } finally { setBusy(false); }
  };

  const confirmWithdraw = async () => {
    setBusy(true);
    try {
      const d = await storiesFetch<{ message?: string }>("/writer/withdraw", { method: "POST", token, body: { code: wdCode } });
      say(d.message || "Withdrawal requested");
      setWdOpen(false);
      setWdStage("form");
      setWd({ msisdn: "", accountName: "", amount: "" });
      setWdCode("");
      await loadBalance(token);
    } catch (e) { fail(e); } finally { setBusy(false); }
  };

  const selectStory = async (s: Story) => {
    setSelected(s);
    setError("");
    await Promise.all([loadEpisodes(token, s.id), loadBuyers(token, s.id)]);
  };

  const user = JSON.parse(typeof window !== "undefined" ? localStorage.getItem(USER_KEY) || "{}" : "{}");

  return (
    <div className="min-h-screen bg-[#f6f7f4]">
      <div className="max-w-5xl mx-auto p-4 sm:p-6">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h1 className="text-2xl font-black text-gray-900 flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-emerald-600" /> My stories
          </h1>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500 hidden sm:inline">{user.firstName || user.username || "Writer"}</span>
            <button onClick={() => load(token)} className={secondaryButton}><RefreshCcw className="w-4 h-4" /> Refresh</button>
            <button onClick={logout} className={secondaryButton}><LogOut className="w-4 h-4" /> Log out</button>
          </div>
        </div>
        <p className="mt-1 text-sm text-gray-500">
          Publish stories to <a href="/stories" target="_blank" className="text-emerald-700 font-semibold">/stories</a> — readers pay once to unlock all episodes.
        </p>

        {msg && <p className="mt-3 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2 text-sm text-emerald-800 flex items-center gap-2"><Check className="w-4 h-4" />{msg}</p>}
        {error && <p className="mt-3 rounded-xl bg-red-50 border border-red-200 px-4 py-2 text-sm text-red-700">{error}</p>}

        {/* Earnings & withdraw */}
        <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0"><Wallet className="w-5 h-5" /></span>
              <div>
                <h2 className="font-bold text-gray-900">Earnings</h2>
                <p className="text-[11px] text-gray-400">You keep 90% of every unlock · earned {rwf(balance?.net ?? 0)}{balance?.pendingWithdrawals ? ` · ${rwf(balance.pendingWithdrawals)} pending` : ""}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <p className="text-lg font-black text-emerald-700">{rwf(balance?.available ?? 0)} <span className="text-[11px] font-semibold text-gray-400">available</span></p>
              <button onClick={() => setWdOpen((o) => !o)} disabled={!balance?.available} className="rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold px-4 py-2 text-sm">Withdraw</button>
            </div>
          </div>

          {wdOpen && (
            <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50/40 p-3 space-y-3">
              {wdStage === "form" && (
                <>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className={labelClass}>Mobile money number</label>
                      <input className={inputClass} inputMode="numeric" placeholder="0788123456 or 0732123456" value={wd.msisdn} onChange={(e) => setWd({ ...wd, msisdn: e.target.value })} />
                    </div>
                    <div>
                      <label className={labelClass}>Name on the account</label>
                      <input className={inputClass} placeholder="Full name" value={wd.accountName} onChange={(e) => setWd({ ...wd, accountName: e.target.value })} />
                    </div>
                  </div>
                  <div>
                    <label className={labelClass}>Amount (RWF)</label>
                    <div className="flex gap-2">
                      <input className={inputClass} type="number" min={1} placeholder={String(balance?.available ?? 0)} value={wd.amount} onChange={(e) => setWd({ ...wd, amount: e.target.value })} />
                      <button type="button" onClick={() => setWd({ ...wd, amount: String(balance?.available ?? 0) })} className={secondaryButton}>Max</button>
                    </div>
                  </div>
                  <button onClick={requestWithdrawCode} disabled={busy} className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold py-2.5 text-sm">
                    {busy ? "Sending code…" : "Get verification code"}
                  </button>
                </>
              )}
              {wdStage === "code" && (
                <>
                  <p className="text-xs text-gray-500">A 6-digit code was sent to <b>{wdSentTo}</b>. Enter it to continue.</p>
                  <input className={inputClass + " tracking-[0.4em] text-center font-mono"} inputMode="numeric" maxLength={6} placeholder="000000" value={wdCode} onChange={(e) => setWdCode(e.target.value.replace(/\D/g, "").slice(0, 6))} />
                  <div className="flex gap-2">
                    <button onClick={() => setWdStage("confirm")} disabled={wdCode.length !== 6} className="flex-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold py-2.5 text-sm">Continue</button>
                    <button onClick={requestWithdrawCode} disabled={busy} className={secondaryButton}>Resend</button>
                  </div>
                </>
              )}
              {wdStage === "confirm" && (
                <div className="space-y-3">
                  <div className="rounded-xl bg-white border border-emerald-100 p-3 text-sm">
                    <p>Send <b className="text-emerald-700">{rwf(parseInt(wd.amount, 10) || 0)}</b> to <b className="font-mono">{wd.msisdn}</b></p>
                    <p className="text-xs text-gray-500 mt-1">Account name: {wd.accountName}</p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={confirmWithdraw} disabled={busy} className="flex-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold py-2.5 text-sm">{busy ? "Sending…" : "Withdraw"}</button>
                    <button onClick={() => setWdStage("code")} className={secondaryButton}>Back</button>
                  </div>
                </div>
              )}
            </div>
          )}

          {withdrawals.length > 0 && (
            <div className="mt-3 divide-y divide-gray-100">
              {withdrawals.map((w) => (
                <div key={w.id} className="py-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                  <span className="font-bold text-gray-900">{rwf(w.amount)}</span>
                  <span className="font-mono text-gray-600 text-xs">{w.phone}</span>
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${w.status === "PAID" ? "bg-emerald-50 text-emerald-700" : w.status === "PENDING" ? "bg-amber-50 text-amber-700" : "bg-red-50 text-red-600"}`}>{w.status}</span>
                  <span className="text-[11px] text-gray-400">{formatDateTime(w.requestedAt)}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* My account */}
        <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3 min-w-0">
              <button type="button" onClick={() => avatarRef.current?.click()} title="Change photo" className="relative w-14 h-14 rounded-2xl overflow-hidden bg-emerald-100 flex items-center justify-center shrink-0 group">
                {profile?.avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={profile.avatar} alt="" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-7 h-7 text-emerald-700" />
                )}
                <span className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"><Camera className="w-5 h-5 text-white" /></span>
              </button>
              <input ref={avatarRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadAvatar(f); e.target.value = ""; }} />
              <div className="min-w-0">
                <p className="font-black text-gray-900 truncate">{profile?.firstName || user.firstName || user.username || "Writer"} {profile?.lastName || ""}</p>
                <p className="text-xs text-gray-500 truncate">{profile?.username ? `@${profile.username}` : ""}{profile?.email ? ` · ${profile.email}` : ""}</p>
                {profile?.bio && <p className="mt-0.5 text-xs text-gray-400 line-clamp-1">{profile.bio}</p>}
              </div>
            </div>
            <button type="button" onClick={() => setEditProfile(!editProfile)} className={secondaryButton}>{editProfile ? "Close" : "Edit profile"}</button>
          </div>
          {editProfile && (
            <div className="mt-4 grid sm:grid-cols-2 gap-3 border-t border-gray-100 pt-4">
              <div>
                <label className={labelClass}>Pen name</label>
                <input className={inputClass} value={profileEdit.firstName} onChange={(e) => setProfileEdit({ ...profileEdit, firstName: e.target.value })} maxLength={100} />
              </div>
              <div>
                <label className={labelClass}>Bio — shown on your author page</label>
                <input className={inputClass} value={profileEdit.bio} onChange={(e) => setProfileEdit({ ...profileEdit, bio: e.target.value })} maxLength={500} placeholder="A short line about you" />
              </div>
              <div>
                <label className={labelClass}>Current password (only to change it)</label>
                <input className={inputClass} type="password" value={profileEdit.password} onChange={(e) => setProfileEdit({ ...profileEdit, password: e.target.value })} autoComplete="current-password" />
              </div>
              <div>
                <label className={labelClass}>New password (6+ chars)</label>
                <input className={inputClass} type="password" minLength={6} value={profileEdit.newPassword} onChange={(e) => setProfileEdit({ ...profileEdit, newPassword: e.target.value })} autoComplete="new-password" />
              </div>
              <div className="sm:col-span-2">
                <button onClick={saveProfile} disabled={busy} className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold py-2.5 text-sm flex items-center justify-center gap-2">
                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />} Save profile
                </button>
              </div>
            </div>
          )}
        </section>

        <div className="mt-6 grid lg:grid-cols-2 gap-6">
          {/* Left: create + list */}
          <div className="space-y-6">
            <section className="rounded-2xl border border-gray-200 bg-white p-4">
              <h2 className="font-bold text-gray-900">New story</h2>
              <div className="mt-3 space-y-3">
                <div><label className={labelClass}>Title *</label><input className={inputClass} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Urukundo rwa Kigali" /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className={labelClass}>Writer</label><input className={inputClass} value={form.writer} onChange={(e) => setForm({ ...form, writer: e.target.value })} /></div>
                  <div><label className={labelClass}>Place</label><input className={inputClass} value={form.place} onChange={(e) => setForm({ ...form, place: e.target.value })} placeholder="Kigali, Rwanda" /></div>
                </div>
                <div><label className={labelClass}>Description</label><textarea className={inputClass} rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
                <div>
                  <label className={labelClass}>Story type</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => setForm({ ...form, storyType: "FULL" })} className={`px-3 py-2.5 rounded-xl border-2 text-sm font-bold transition-colors ${form.storyType === "FULL" ? "border-emerald-600 bg-emerald-50 text-emerald-700" : "border-gray-200 text-gray-500 hover:border-gray-300"}`}>
                      Full story
                      <span className="block text-[10px] font-semibold opacity-70">One piece — no episodes</span>
                    </button>
                    <button type="button" onClick={() => setForm({ ...form, storyType: "EPISODES" })} className={`px-3 py-2.5 rounded-xl border-2 text-sm font-bold transition-colors ${form.storyType === "EPISODES" ? "border-emerald-600 bg-emerald-50 text-emerald-700" : "border-gray-200 text-gray-500 hover:border-gray-300"}`}>
                      Episodes
                      <span className="block text-[10px] font-semibold opacity-70">Split into parts</span>
                    </button>
                  </div>
                </div>
                <div className={`grid ${form.storyType === "EPISODES" ? "grid-cols-2" : "grid-cols-1"} gap-3`}>
                  <div>
                    <label className={labelClass}>Category</label>
                    <select className={inputClass} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                      <option value="URUKUNDO">Urukundo (love)</option>
                      <option value="UMURYANGO">Umuryango (family)</option>
                      <option value="IZITEYE UBWOBA">Iziteye ubwoba (horror)</option>
                      <option value="INKURU MPAMO">Inkuru mpamo (moral)</option>
                    </select>
                  </div>
                  {form.storyType === "EPISODES" && (
                    <div>
                      <label className={labelClass}>Episodes (1–10)</label>
                      <div className="flex items-center gap-2">
                        <button type="button" onClick={() => setForm({ ...form, epCount: Math.max(1, (form.epCount || 1) - 1), bodyEp: Math.min(form.bodyEp || 1, Math.max(1, (form.epCount || 1) - 1)) })} className="w-9 h-9 rounded-lg border border-gray-300 font-black text-gray-600 hover:bg-gray-50">−</button>
                        <span className="flex-1 text-center font-black text-lg text-gray-900">{form.epCount}</span>
                        <button type="button" onClick={() => setForm({ ...form, epCount: Math.min(10, (form.epCount || 1) + 1) })} className="w-9 h-9 rounded-lg border border-gray-300 font-black text-gray-600 hover:bg-gray-50">+</button>
                      </div>
                    </div>
                  )}
                </div>
                <div>
                  <label className={labelClass}>{form.storyType === "FULL" ? "Full story text" : "Story text"}</label>
                  {form.storyType === "EPISODES" && (
                    <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-gray-600">
                      Save this text as Episode
                      <button type="button" onClick={() => setForm({ ...form, bodyEp: Math.max(1, (form.bodyEp || 1) - 1) })} className="w-7 h-7 rounded-lg border border-gray-300 font-black text-gray-600 hover:bg-gray-50">−</button>
                      <span className="w-6 text-center font-black text-sm text-emerald-700">{form.bodyEp}</span>
                      <button type="button" onClick={() => setForm({ ...form, bodyEp: Math.min(form.epCount || 1, (form.bodyEp || 1) + 1) })} className="w-7 h-7 rounded-lg border border-gray-300 font-black text-gray-600 hover:bg-gray-50">+</button>
                      <span className="text-gray-400">(empty slots are created too)</span>
                    </div>
                  )}
                  <textarea className={inputClass} rows={10} value={form.storyBody} onChange={(e) => setForm({ ...form, storyBody: e.target.value })} placeholder="Paste or write the story here… blank line between paragraphs" />
                  <label className="mt-1 flex items-center gap-2 text-xs font-semibold text-gray-600">
                    <input type="checkbox" checked={form.firstFree} onChange={(e) => setForm({ ...form, firstFree: e.target.checked })} /> Free (readers get it without paying)
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-3 items-end">
                  <div>
                    <label className={labelClass}>Unlock price (RWF) — 0 = free</label>
                    <input className={inputClass} type="number" min={0} value={form.priceRwf} onChange={(e) => setForm({ ...form, priceRwf: e.target.value })} />
                  </div>
                  <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 pb-2">
                    <input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} /> Publish now
                  </label>
                </div>
                <div>
                  <label className={labelClass}>Cover image</label>
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={() => fileRef.current?.click()} className={secondaryButton}>
                      {coverPct !== null ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImagePlus className="w-4 h-4" />}
                      {coverPct !== null ? `Uploading ${coverPct}%` : "Upload cover"}
                    </button>
                    <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && uploadCover(e.target.files[0])} />
                    {form.coverImage && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={form.coverImage} alt="cover" className="w-14 h-14 rounded-lg object-cover border" />
                    )}
                  </div>
                </div>
                <button onClick={createStory} disabled={busy || !form.title.trim()} className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold py-2.5 text-sm">
                  {busy ? "Publishing…" : "Publish story"}
                </button>
              </div>
            </section>

            <section className="rounded-2xl border border-gray-200 bg-white p-4">
              <h2 className="font-bold text-gray-900">My stories ({stories.length})</h2>
              <div className="mt-3 divide-y divide-gray-100">
                {stories.map((s) => (
                  <div key={s.id} className={`py-3 flex items-center gap-3 cursor-pointer ${selected?.id === s.id ? "bg-emerald-50/60 -mx-2 px-2 rounded-xl" : ""}`} onClick={() => selectStory(s)}>
                    {s.coverImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={s.coverImage} alt="" className="w-12 h-12 rounded-lg object-cover border shrink-0" />
                    ) : (
                      <div className="w-12 h-12 rounded-lg bg-gray-100 flex items-center justify-center shrink-0"><BookOpen className="w-5 h-5 text-gray-400" /></div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-gray-900 truncate">{s.title}</p>
                      <p className="text-xs text-gray-500">{s.category} · {(s.episodeCount || 1) > 1 ? `${s.episodeCount} eps` : "Full story"} · {s.priceRwf ? rwf(s.priceRwf) : "Free"} · {s.unlocks || 0} readers paid · {rwf(s.gross || 0)}</p>
                      <p className="text-[11px] font-semibold">{s.published ? <span className="text-emerald-700">Published</span> : <span className="text-amber-600">Hidden</span>} · /stories/{s.slug}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <button onClick={() => openStoryEdit(s)} className="px-2 py-1 rounded-lg text-[11px] font-black text-emerald-700 bg-emerald-50 hover:bg-emerald-100 uppercase tracking-wide">Edit</button>
                      <button onClick={() => updateStory(s.id, { published: !s.published })} title={s.published ? "Hide from readers" : "Make visible"} className={`px-2 py-1 rounded-lg text-[11px] font-black uppercase tracking-wide ${s.published ? "text-amber-700 bg-amber-50 hover:bg-amber-100" : "text-emerald-700 bg-emerald-50 hover:bg-emerald-100"}`}>
                        {s.published ? "Hide" : "Show"}
                      </button>
                      <button onClick={() => deleteStory(s.id)} className="px-2 py-1 rounded-lg text-[11px] font-black text-red-600 bg-red-50 hover:bg-red-100 uppercase tracking-wide">Delete</button>
                    </div>
                  </div>
                ))}
                {stories.length === 0 && <p className="py-6 text-sm text-gray-400 text-center">No stories yet — publish your first one above.</p>}
              </div>
            </section>
          </div>

          {/* Right: episodes + buyers of selected story */}
          <div className="space-y-6 h-fit">
            {editingStory && selected && (
              <section ref={editPanelRef} className="rounded-2xl border-2 border-emerald-200 bg-white p-4 scroll-mt-4">
                <h2 className="font-bold text-gray-900">Edit story — {selected.title}</h2>
                <div className="mt-3 space-y-3">
                  <div>
                    <label className={labelClass}>Story type</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button type="button" onClick={() => setStoryEdit({ ...storyEdit, storyType: "FULL" })} className={`px-3 py-2.5 rounded-xl border-2 text-sm font-bold transition-colors ${storyEdit.storyType === "FULL" ? "border-emerald-600 bg-emerald-50 text-emerald-700" : "border-gray-200 text-gray-500 hover:border-gray-300"}`}>
                        Full story
                        <span className="block text-[10px] font-semibold opacity-70">One piece — no episodes</span>
                      </button>
                      <button type="button" onClick={() => setStoryEdit({ ...storyEdit, storyType: "EPISODES" })} className={`px-3 py-2.5 rounded-xl border-2 text-sm font-bold transition-colors ${storyEdit.storyType === "EPISODES" ? "border-emerald-600 bg-emerald-50 text-emerald-700" : "border-gray-200 text-gray-500 hover:border-gray-300"}`}>
                        Episodes
                        <span className="block text-[10px] font-semibold opacity-70">Split into parts</span>
                      </button>
                    </div>
                    {storyEdit.storyType === "FULL" && episodes.length > 1 && (
                      <p className="mt-1 text-[11px] font-semibold text-amber-600">Saving will delete episodes 2–{episodes.length} and keep only the first text.</p>
                    )}
                  </div>
                  <div><label className={labelClass}>Title</label><input className={inputClass} value={storyEdit.title} onChange={(e) => setStoryEdit({ ...storyEdit, title: e.target.value })} /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div><label className={labelClass}>Writer</label><input className={inputClass} value={storyEdit.writer} onChange={(e) => setStoryEdit({ ...storyEdit, writer: e.target.value })} /></div>
                    <div><label className={labelClass}>Place</label><input className={inputClass} value={storyEdit.place} onChange={(e) => setStoryEdit({ ...storyEdit, place: e.target.value })} /></div>
                  </div>
                  <div><label className={labelClass}>Description</label><textarea className={inputClass} rows={2} value={storyEdit.description} onChange={(e) => setStoryEdit({ ...storyEdit, description: e.target.value })} /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className={labelClass}>Category</label>
                      <select className={inputClass} value={storyEdit.category} onChange={(e) => setStoryEdit({ ...storyEdit, category: e.target.value })}>
                        <option value="URUKUNDO">Urukundo (love)</option>
                        <option value="UMURYANGO">Umuryango (family)</option>
                        <option value="IZITEYE UBWOBA">Iziteye ubwoba (horror)</option>
                        <option value="INKURU MPAMO">Inkuru mpamo (moral)</option>
                      </select>
                    </div>
                    <div><label className={labelClass}>Unlock price (RWF) — 0 = free</label><input className={inputClass} type="number" min={0} value={storyEdit.priceRwf} onChange={(e) => setStoryEdit({ ...storyEdit, priceRwf: e.target.value })} /></div>
                  </div>
                  <div>
                    <label className={labelClass}>Cover image</label>
                    <div className="flex items-center gap-3">
                      <button type="button" onClick={() => editCoverRef.current?.click()} className={secondaryButton}>
                        {editCoverPct !== null ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImagePlus className="w-4 h-4" />}
                        {editCoverPct !== null ? `Uploading ${editCoverPct}%` : "Change cover"}
                      </button>
                      <input ref={editCoverRef} type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && uploadEditCover(e.target.files[0])} />
                      {storyEdit.coverImage && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={storyEdit.coverImage} alt="cover" className="w-14 h-14 rounded-lg object-cover border" />
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2 pt-1">
                    <button onClick={saveStoryEdit} disabled={busy || !storyEdit.title.trim()} className="flex-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold py-2.5 text-sm">
                      {busy ? "Saving…" : "Save changes"}
                    </button>
                    <button onClick={() => setEditingStory(false)} className="rounded-xl border border-gray-300 text-gray-600 font-semibold px-4 py-2.5 text-sm">Cancel</button>
                  </div>
                </div>
              </section>
            )}
            <section className="rounded-2xl border border-gray-200 bg-white p-4">
              <h2 className="font-bold text-gray-900">Episodes {selected ? `— ${selected.title}` : ""}</h2>
              {!selected ? (
                <p className="mt-3 text-sm text-gray-400">Select a story on the left to manage its episodes.</p>
              ) : (
                <div className="mt-3 space-y-3">
                  {episodes.map((ep) => (
                    <div key={ep.id} className="rounded-xl border border-gray-100 p-3">
                      {editingEp === ep.id ? (
                        <div className="space-y-2">
                          <input className={inputClass} value={epEdit.title} onChange={(e) => setEpEdit({ ...epEdit, title: e.target.value })} placeholder={`Episode ${ep.position} title`} />
                          <textarea className={inputClass} rows={6} value={epEdit.body} onChange={(e) => setEpEdit({ ...epEdit, body: e.target.value })} />
                          <label className="flex items-center gap-2 text-xs font-semibold text-gray-600">
                            <input type="checkbox" checked={epEdit.isFree} onChange={(e) => setEpEdit({ ...epEdit, isFree: e.target.checked })} /> Free episode
                          </label>
                          <div className="flex gap-2">
                            <button onClick={() => saveEpisode(ep.id)} className="rounded-lg bg-emerald-600 text-white text-xs font-bold px-3 py-1.5"><Check className="w-3.5 h-3.5 inline mr-1" />Save</button>
                            <button onClick={() => setEditingEp(null)} className="rounded-lg border border-gray-200 text-xs font-semibold px-3 py-1.5 text-gray-600"><X className="w-3.5 h-3.5 inline mr-1" />Cancel</button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-start gap-3">
                          <span className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center text-xs font-black shrink-0">{ep.position}</span>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-gray-900">{ep.title || `Episode ${ep.position}`}</p>
                            <p className="text-[11px] text-gray-400">{ep.isFree ? "Free" : "Paid"} · {(ep.body || "").length ? `${(ep.body || "").length} chars` : "empty — hidden from readers"}</p>
                          </div>
                          <button onClick={() => { setEditingEp(ep.id); setEpEdit({ title: ep.title, body: ep.body || "", isFree: ep.isFree }); }} className="text-xs font-semibold text-emerald-700 px-2 py-1 rounded-lg hover:bg-emerald-50">Edit</button>
                          <button onClick={() => deleteEpisode(ep.id)} className="p-1.5 text-red-400 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      )}
                    </div>
                  ))}

                  <div className="rounded-xl border-2 border-dashed border-gray-200 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-black tracking-widest text-gray-500 uppercase flex items-center gap-1"><Plus className="w-3.5 h-3.5" /> Add episode</p>
                      <label className="flex items-center gap-1.5 text-[11px] font-semibold text-gray-500">as EP
                        <input type="number" min={1} max={10} value={epForm.position} onChange={(e) => setEpForm({ ...epForm, position: e.target.value })} placeholder={String((episodes.length ? Math.max(...episodes.map((x) => x.position)) : 0) + 1)} className="w-14 rounded-lg border border-gray-200 px-2 py-1 text-center text-xs" />
                      </label>
                    </div>
                    <input className={inputClass} value={epForm.title} onChange={(e) => setEpForm({ ...epForm, title: e.target.value })} placeholder="Episode title" />
                    <textarea className={inputClass} rows={6} value={epForm.body} onChange={(e) => setEpForm({ ...epForm, body: e.target.value })} placeholder="Write the episode here… (blank line between paragraphs)" />
                    <label className="flex items-center gap-2 text-xs font-semibold text-gray-600">
                      <input type="checkbox" checked={epForm.isFree} onChange={(e) => setEpForm({ ...epForm, isFree: e.target.checked })} /> Free episode (no payment needed)
                    </label>
                    <button onClick={addEpisode} disabled={busy || !epForm.body.trim()} className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold py-2 text-sm">
                      {busy ? "Adding…" : "Add episode"}
                    </button>
                  </div>
                </div>
              )}
            </section>

            {/* Readers who paid */}
            <section className="rounded-2xl border border-gray-200 bg-white p-4">
              <h2 className="font-bold text-gray-900 flex items-center gap-2"><Banknote className="w-5 h-5 text-emerald-600" /> Readers who paid</h2>
              {!selected ? (
                <p className="mt-3 text-sm text-gray-400">Select a story to see its buyers.</p>
              ) : (
                <div className="mt-3">
                  <p className="text-xs text-gray-500 flex items-center gap-1.5"><Users className="w-3.5 h-3.5" /> {buyers.length} {buyers.length === 1 ? "reader" : "readers"} unlocked “{selected.title}” · earned {rwf(buyers.reduce((t, b) => t + b.amount, 0))}</p>
                  <div className="mt-2 divide-y divide-gray-100">
                    {buyers.map((b) => (
                      <div key={b.id} className="py-2 flex items-center justify-between text-sm">
                        <span className="font-mono text-gray-800">{b.phone}</span>
                        <span className="font-bold text-emerald-700">{rwf(b.amount)}</span>
                        <span className="text-[11px] text-gray-400">{formatDateTime(b.paidAt)}</span>
                      </div>
                    ))}
                    {buyers.length === 0 && <p className="py-4 text-sm text-gray-400 text-center">No payments yet — share your story link!</p>}
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>

        {/* Payments — every sale across all stories */}
        <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-gray-900 flex items-center gap-2"><Banknote className="w-5 h-5 text-emerald-600" /> Payments</h2>
            <p className="text-xs text-gray-500">{sales.length} {sales.length === 1 ? "payment" : "payments"} · total earned {rwf(sales.reduce((t, s) => t + s.amount, 0))}</p>
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wide text-gray-400 border-b border-gray-100">
                  <th className="py-2 pr-3 font-bold">Story</th>
                  <th className="py-2 pr-3 font-bold">Number used</th>
                  <th className="py-2 pr-3 font-bold">Paid</th>
                  <th className="py-2 font-bold">When</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {sales.map((b) => (
                  <tr key={b.id}>
                    <td className="py-2 pr-3 font-semibold text-gray-900">{b.story || "—"}</td>
                    <td className="py-2 pr-3 font-mono text-gray-800">{b.phone}</td>
                    <td className="py-2 pr-3 font-bold text-emerald-700">{rwf(b.amount)}</td>
                    <td className="py-2 text-[11px] text-gray-400 whitespace-nowrap">{formatDateTime(b.paidAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {sales.length === 0 && <p className="py-4 text-sm text-gray-400 text-center">No payments yet — sales will appear here the moment a reader pays.</p>}
          </div>
        </section>
      </div>
    </div>
  );
}

