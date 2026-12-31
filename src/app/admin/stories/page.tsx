"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Check,
  Eye,
  EyeOff,
  ImagePlus,
  Loader2,
  Plus,
  RefreshCcw,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import { ADMIN_TOKEN_KEY, D2fError, d2fUpload, rwf, formatDateTime } from "@/lib/d2f";
import { storiesFetch, type Story, type StoryEpisode } from "@/lib/stories";
import { inputClass, labelClass, secondaryButton } from "@/components/music/D2fForms";

export default function AdminStoriesPage() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [stories, setStories] = useState<Story[]>([]);
  const [selected, setSelected] = useState<Story | null>(null);
  const [episodes, setEpisodes] = useState<StoryEpisode[]>([]);
  const [wdList, setWdList] = useState<{ id: string; amount: number; msisdn: string; accountName: string; status: string; note: string | null; requestedAt: string; user?: { firstName?: string; lastName?: string; username?: string; email?: string } }[]>([]);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [coverPct, setCoverPct] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({ title: "", writer: "Michou", place: "", description: "", priceRwf: "500", coverImage: "", storyBody: "", firstFree: true, epCount: 2, category: "URUKUNDO", published: false });
  const [epForm, setEpForm] = useState({ title: "", body: "", isFree: false });
  const [editingEp, setEditingEp] = useState<string | null>(null);
  const [epEdit, setEpEdit] = useState({ title: "", body: "", isFree: false });

  const load = useCallback(async (t: string) => {
    const d = await storiesFetch<{ stories: Story[] }>("/admin", { token: t });
    setStories(d.stories || []);
  }, []);

  const loadEpisodes = useCallback(async (t: string, storyId: string) => {
    const d = await storiesFetch<{ episodes: StoryEpisode[] }>(`/admin/${storyId}/episodes`, { token: t });
    setEpisodes(d.episodes || []);
  }, []);

  const loadWd = useCallback(async (t: string) => {
    const d = await storiesFetch<{ withdrawals: typeof wdList }>("/admin/withdrawals", { token: t });
    setWdList(d.withdrawals || []);
  }, []);

  useEffect(() => {
    const stored = localStorage.getItem(ADMIN_TOKEN_KEY);
    const user = JSON.parse(localStorage.getItem("umunsi_admin_user") || "{}");
    if (!stored || user.role !== "ADMIN") { router.push("/admin/login"); return; }
    setToken(stored);
    load(stored).catch(() => setError("Could not load stories."));
    loadWd(stored).catch(() => {});
  }, [router, load, loadWd]);

  const say = (m: string) => { setMsg(m); setError(""); setTimeout(() => setMsg(""), 4000); };
  const fail = (e: unknown) => setError(e instanceof D2fError || e instanceof Error ? e.message : "Failed");

  const uploadCover = async (file: File) => {
    setCoverPct(0);
    try {
      const res = await d2fUpload(file, "image", token, setCoverPct);
      if (res.url) setForm((f) => ({ ...f, coverImage: res.url! }));
    } catch (e) {
      fail(e);
    } finally {
      setCoverPct(null);
    }
  };

  const createStory = async () => {
    setBusy(true);
    try {
      const d = await storiesFetch<{ story: Story }>("/admin", {
        method: "POST",
        token,
        body: { ...form, priceRwf: parseInt(form.priceRwf, 10) || 0 },
      });
      const total = Math.min(10, Math.max(1, form.epCount || 1));
      for (let i = 1; i <= total; i += 1) {
        await storiesFetch(`/admin/${d.story.id}/episodes`, {
          method: "POST",
          token,
          body: i === 1
            ? { title: "Episode 1", body: form.storyBody, isFree: form.firstFree }
            : { title: `Episode ${i}`, body: "", isFree: false },
        });
      }
      const fresh = await storiesFetch<{ stories: Story[] }>("/admin", { token });
      setStories(fresh.stories || []);
      setForm({ title: "", writer: "Michou", place: "", description: "", priceRwf: "500", coverImage: "", storyBody: "", firstFree: true, epCount: 2, category: "URUKUNDO", published: false });
      setSelected(d.story);
      await loadEpisodes(token, d.story.id);
      say(`Story created: /stories/${d.story.slug}`);
    } catch (e) { fail(e); } finally { setBusy(false); }
  };

  const updateStory = async (patch: Record<string, unknown>) => {
    if (!selected) return;
    try {
      const d = await storiesFetch<{ story: Story }>(`/admin/${selected.id}`, { method: "PUT", token, body: patch });
      setStories((s) => s.map((x) => (x.id === d.story.id ? { ...x, ...d.story } : x)));
      setSelected(d.story);
      say("Saved");
    } catch (e) { fail(e); }
  };

  const deleteStory = async (id: string) => {
    if (!confirm("Delete this story and all its episodes?")) return;
    try {
      await storiesFetch(`/admin/${id}`, { method: "DELETE", token });
      setStories((s) => s.filter((x) => x.id !== id));
      if (selected?.id === id) { setSelected(null); setEpisodes([]); }
      say("Story deleted");
    } catch (e) { fail(e); }
  };

  const addEpisode = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      await storiesFetch(`/admin/${selected.id}/episodes`, { method: "POST", token, body: epForm });
      setEpForm({ title: "", body: "", isFree: false });
      await loadEpisodes(token, selected.id);
      await load(token);
      say("Episode added");
    } catch (e) { fail(e); } finally { setBusy(false); }
  };

  const saveEpisode = async (id: string) => {
    try {
      await storiesFetch(`/admin/episodes/${id}`, { method: "PUT", token, body: epEdit });
      setEditingEp(null);
      if (selected) await loadEpisodes(token, selected.id);
      say("Episode saved");
    } catch (e) { fail(e); }
  };

  const resolveWd = async (id: string, status: "PAID" | "REJECTED") => {
    const note = status === "REJECTED" ? (prompt("Reason for rejecting?", "") || "") : "";
    if (status === "REJECTED" && !note) return;
    try {
      await storiesFetch(`/admin/withdrawals/${id}`, { method: "PUT", token, body: { status, note } });
      await loadWd(token);
      say(status === "PAID" ? "Marked as paid" : "Rejected - balance released to the writer");
    } catch (e) { fail(e); }
  };

  const payWd = async (id: string) => {
    setBusy(true);
    try {
      const d = await storiesFetch<{ message?: string }>(`/admin/withdrawals/${id}/pay`, { method: "PUT", token });
      say(d.message || "Payout sent");
      await loadWd(token);
    } catch (e) { fail(e); } finally { setBusy(false); }
  };

  const deleteEpisode = async (id: string) => {
    if (!confirm("Delete this episode?")) return;
    try {
      await storiesFetch(`/admin/episodes/${id}`, { method: "DELETE", token });
      if (selected) await loadEpisodes(token, selected.id);
    } catch (e) { fail(e); }
  };

  const selectStory = async (s: Story) => {
    setSelected(s);
    setError("");
    await loadEpisodes(token, s.id);
  };

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-black text-gray-900 flex items-center gap-2">
          <BookOpen className="w-6 h-6 text-emerald-600" /> The Story Teller
        </h1>
        <button onClick={() => load(token)} className={secondaryButton}><RefreshCcw className="w-4 h-4" /> Refresh</button>
      </div>
      <p className="mt-1 text-sm text-gray-500">
        Serialized stories — free episodes read open, one MoMo payment unlocks the rest. Public page:{" "}
        <a href="/stories" target="_blank" className="text-emerald-700 font-semibold">/stories</a>
      </p>

      {msg && <p className="mt-3 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2 text-sm text-emerald-800 flex items-center gap-2"><Check className="w-4 h-4" />{msg}</p>}
      {error && <p className="mt-3 rounded-xl bg-red-50 border border-red-200 px-4 py-2 text-sm text-red-700">{error}</p>}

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
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Category</label>
                  <select className={inputClass} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  <option value="URUKUNDO">Urukundo (love & romance)</option>
                  <option value="UMURYANGO">Umuryango (family)</option>
                  <option value="IZITEYE UBWOBA">Iziteye ubwoba (horror)</option>
                  <option value="INKURU MPAMO">Inkuru mpamo (moral tales)</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Episodes (1–10)</label>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => setForm({ ...form, epCount: Math.max(1, (form.epCount || 1) - 1) })} className="w-9 h-9 rounded-lg border border-gray-300 font-black text-gray-600 hover:bg-gray-50">−</button>
                    <span className="flex-1 text-center font-black text-lg text-gray-900">{form.epCount}</span>
                    <button type="button" onClick={() => setForm({ ...form, epCount: Math.min(10, (form.epCount || 1) + 1) })} className="w-9 h-9 rounded-lg border border-gray-300 font-black text-gray-600 hover:bg-gray-50">+</button>
                  </div>
                  <p className="mt-1 text-[11px] text-gray-400">Text below = Episode 1; the rest are created as empty slots to fill in.</p>
                </div>
              </div>
              <div><label className={labelClass}>Description</label><textarea className={inputClass} rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
              <div>
                <label className={labelClass}>Story text — saved as Episode 1</label>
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
                {busy ? "Creating…" : "Create story"}
              </button>
            </div>
          </section>

          <section className="rounded-2xl border border-gray-200 bg-white p-4">
            <h2 className="font-bold text-gray-900">All stories ({stories.length})</h2>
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
                    <p className="text-xs text-gray-500">{s.category} · {s.episodeCount} eps · {s.priceRwf ? rwf(s.priceRwf) : "Free"} · {s.unlocks || 0} unlocks · {rwf(s.gross || 0)}</p>
                    <p className="text-[11px] font-semibold">{s.published ? <span className="text-emerald-700">Published</span> : <span className="text-amber-600">Draft</span>} · /stories/{s.slug}</p>
                  </div>
                  <button
                    title={s.published ? "Unpublish" : "Publish"}
                    onClick={(e) => { e.stopPropagation(); updateStory({ published: !s.published }); if (selected?.id !== s.id) setSelected(s); }}
                    className="p-2 rounded-lg text-gray-500 hover:bg-gray-100"
                  >
                    {s.published ? <Eye className="w-4 h-4 text-emerald-600" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                  <button title="Delete" onClick={(e) => { e.stopPropagation(); deleteStory(s.id); }} className="p-2 rounded-lg text-red-400 hover:bg-red-50"><Trash2 className="w-4 h-4" /></button>
                </div>
              ))}
              {stories.length === 0 && <p className="py-6 text-sm text-gray-400 text-center">No stories yet — create the first one above.</p>}
            </div>
          </section>
        </div>

        {/* Right: episodes of selected story */}
        <section className="rounded-2xl border border-gray-200 bg-white p-4 h-fit">
          <h2 className="font-bold text-gray-900">Episodes {selected ? `— ${selected.title}` : ""}</h2>
          {selected && (
            <div className="mt-2 flex items-center gap-2">
              <span className="text-xs font-semibold text-gray-500">Category:</span>
              <select
                className="rounded-lg border border-gray-200 px-2 py-1 text-xs font-semibold"
                value={selected.category || "URUKUNDO"}
                onChange={(e) => updateStory({ category: e.target.value })}
              >
                <option value="URUKUNDO">Urukundo</option>
                <option value="UMURYANGO">Umuryango</option>
                <option value="IZITEYE UBWOBA">Iziteye ubwoba</option>
                <option value="INKURU MPAMO">Inkuru mpamo</option>
              </select>
            </div>
          )}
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
                        <p className="text-[11px] text-gray-400">{ep.isFree ? "Free" : "Paid"} · {(ep.body || "").length} chars</p>
                      </div>
                      <button onClick={() => { setEditingEp(ep.id); setEpEdit({ title: ep.title, body: ep.body || "", isFree: ep.isFree }); }} className="text-xs font-semibold text-emerald-700 px-2 py-1 rounded-lg hover:bg-emerald-50">Edit</button>
                      <button onClick={() => deleteEpisode(ep.id)} className="p-1.5 text-red-400 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  )}
                </div>
              ))}

              <div className="rounded-xl border-2 border-dashed border-gray-200 p-3 space-y-2">
                <p className="text-xs font-black tracking-widest text-gray-500 uppercase flex items-center gap-1"><Plus className="w-3.5 h-3.5" /> Add episode {episodes.length + 1}</p>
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

        {/* Withdrawal requests */}
        <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-4">
          <h2 className="font-bold text-gray-900 flex items-center gap-2"><Wallet className="w-5 h-5 text-emerald-600" /> Withdrawal requests</h2>
          <div className="mt-3 divide-y divide-gray-100">
            {wdList.map((w) => (
              <div key={w.id} className="py-3 flex flex-wrap items-center gap-3 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-gray-900">{rwf(w.amount)} <span className="text-gray-400 font-semibold">to</span> <span className="font-mono">{w.msisdn}</span></p>
                  <p className="text-xs text-gray-500 truncate">{w.accountName} · {w.user?.firstName || w.user?.username || w.user?.email || "writer"} · {formatDateTime(w.requestedAt)}{w.note ? ` · ${w.note}` : ""}</p>
                </div>
                <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${w.status === "PAID" ? "bg-emerald-50 text-emerald-700" : w.status === "PENDING" ? "bg-amber-50 text-amber-700" : "bg-red-50 text-red-600"}`}>{w.status}</span>
                {w.status === "PENDING" && (
                  <div className="flex gap-1.5">
                    <button onClick={() => payWd(w.id)} disabled={busy} className="rounded-lg bg-emerald-600 text-white text-xs font-bold px-3 py-1.5 disabled:opacity-50">Pay via MTN</button>
                    <button onClick={() => resolveWd(w.id, "PAID")} className="rounded-lg border border-gray-200 text-xs font-semibold px-3 py-1.5 text-gray-600">Mark paid</button>
                    <button onClick={() => resolveWd(w.id, "REJECTED")} className="rounded-lg border border-red-200 text-xs font-semibold px-3 py-1.5 text-red-500">Reject</button>
                  </div>
                )}
              </div>
            ))}
            {wdList.length === 0 && <p className="py-3 text-sm text-gray-400">No withdrawal requests.</p>}
          </div>
        </section>
      </div>
    </div>
  );
}
