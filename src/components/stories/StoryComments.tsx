"use client";

import { useCallback, useEffect, useState } from "react";
import { Heart, Loader2, MessageCircle, Send } from "lucide-react";
import { storiesFetch } from "@/lib/stories";

interface StoryComment {
  id: string;
  episodeId?: string | null;
  parentId?: string | null;
  name: string;
  content: string;
  likes: number;
  createdAt: string;
  replies?: StoryComment[];
}

const IDENTITY_KEY = "umunsi_story_commenter";
const LIKED_KEY = "umunsi_story_comment_likes";

const loadIdentity = (): { name: string; phone: string } => {
  try {
    const d = JSON.parse(localStorage.getItem(IDENTITY_KEY) || "{}");
    return { name: d.name || "", phone: d.phone || "" };
  } catch {
    return { name: "", phone: "" };
  }
};

const loadLiked = (): Set<string> => {
  try {
    return new Set(JSON.parse(localStorage.getItem(LIKED_KEY) || "[]"));
  } catch {
    return new Set();
  }
};

const markLiked = (id: string) => {
  const s = loadLiked();
  s.add(id);
  try {
    localStorage.setItem(LIKED_KEY, JSON.stringify(Array.from(s)));
  } catch {}
};

const fmtDate = (iso: string) => {
  const d = new Date(iso);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};

function CommentForm({
  slug,
  episodeId,
  parentId,
  onPosted,
  compact,
}: {
  slug: string;
  episodeId?: string | null;
  parentId?: string | null;
  onPosted: () => void;
  compact?: boolean;
}) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [content, setContent] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    const id = loadIdentity();
    setName(id.name);
    setPhone(id.phone);
  }, []);

  const submit = async () => {
    setError("");
    if (!name.trim()) return setError("Andika izina ryawe.");
    if (!/^\+?[0-9\s-]{8,17}$/.test(phone.trim())) return setError("Andika numero ya telefoni ikora.");
    if (content.trim().length < 2) return setError("Andika igitekerezo cyawe.");
    setBusy(true);
    try {
      await storiesFetch(`/public/story/${slug}/comments`, {
        method: "POST",
        body: { name: name.trim(), phone: phone.trim(), content: content.trim(), episodeId: episodeId || undefined, parentId: parentId || undefined },
      });
      try {
        localStorage.setItem(IDENTITY_KEY, JSON.stringify({ name: name.trim(), phone: phone.trim() }));
      } catch {}
      setContent("");
      setDone(true);
      setTimeout(() => setDone(false), 4000);
      onPosted();
    } catch (e: any) {
      setError(e?.message || "Failed to post. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={compact ? "space-y-2" : "space-y-2.5"}>
      {!compact && (
        <div className="flex gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-emerald-500"
          />
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone number"
            inputMode="tel"
            className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-emerald-500"
          />
        </div>
      )}
      <div className="flex gap-2 items-start">
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={parentId ? "Write a reply…" : "Share your thoughts…"}
          rows={compact ? 2 : 3}
          className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-gray-200 text-sm outline-none focus:border-emerald-500 resize-none"
        />
        <button
          onClick={submit}
          disabled={busy}
          className="shrink-0 w-10 h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white flex items-center justify-center"
        >
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        </button>
      </div>
      {error && <p className="text-xs text-red-600 font-semibold">{error}</p>}
      {done && <p className="text-xs text-emerald-700 font-semibold">Comment posted — thank you!</p>}
    </div>
  );
}

function CommentItem({
  comment,
  slug,
  episodeId,
  liked,
  onLike,
  onPosted,
  depth,
}: {
  comment: StoryComment;
  slug: string;
  episodeId?: string | null;
  liked: Set<string>;
  onLike: (id: string) => void;
  onPosted: () => void;
  depth: number;
}) {
  const [replying, setReplying] = useState(false);
  const isLiked = liked.has(comment.id);

  return (
    <div className={depth > 0 ? "ml-8 mt-3" : ""}>
      <div className="flex gap-2.5">
        <span className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-black shrink-0 uppercase">
          {comment.name.charAt(0) || "?"}
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-sm font-bold text-gray-900 truncate">{comment.name}</p>
            <p className="text-[10px] text-gray-400 shrink-0">{fmtDate(comment.createdAt)}</p>
          </div>
          <p className="mt-0.5 text-sm text-gray-700 leading-relaxed whitespace-pre-wrap break-words">{comment.content}</p>
          <div className="mt-1.5 flex items-center gap-4">
            <button
              onClick={() => !isLiked && onLike(comment.id)}
              className={`flex items-center gap-1 text-xs font-semibold ${isLiked ? "text-rose-500" : "text-gray-400 hover:text-rose-500"}`}
            >
              <Heart className={`w-3.5 h-3.5 ${isLiked ? "fill-rose-500" : ""}`} />
              {comment.likes > 0 ? comment.likes : ""} {isLiked || comment.likes > 0 ? "" : "Like"}
            </button>
            <button
              onClick={() => setReplying((r) => !r)}
              className="text-xs font-semibold text-gray-400 hover:text-emerald-700"
            >
              Reply
            </button>
          </div>
          {replying && (
            <div className="mt-2">
              <CommentForm slug={slug} episodeId={episodeId} parentId={comment.id} compact onPosted={() => { setReplying(false); onPosted(); }} />
            </div>
          )}
        </div>
      </div>
      {(comment.replies || []).map((r) => (
        <CommentItem key={r.id} comment={{ ...r, replies: [] }} slug={slug} episodeId={episodeId} liked={liked} onLike={onLike} onPosted={onPosted} depth={depth + 1} />
      ))}
    </div>
  );
}

export function StoryComments({ slug, episodeId }: { slug: string; episodeId?: string | null }) {
  const [comments, setComments] = useState<StoryComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [liked, setLiked] = useState<Set<string>>(new Set());

  useEffect(() => {
    setLiked(loadLiked());
  }, []);

  const load = useCallback(async () => {
    try {
      const d = await storiesFetch<{ comments: StoryComment[] }>(
        `/public/story/${slug}/comments${episodeId ? `?episode=${encodeURIComponent(episodeId)}` : ""}`
      );
      setComments(d.comments || []);
    } catch {
      setComments([]);
    } finally {
      setLoading(false);
    }
  }, [slug, episodeId]);

  useEffect(() => {
    load();
  }, [load]);

  const onLike = async (id: string) => {
    markLiked(id);
    setLiked((s) => new Set(s).add(id));
    setComments((cs) =>
      cs.map((c) =>
        c.id === id
          ? { ...c, likes: c.likes + 1 }
          : { ...c, replies: (c.replies || []).map((r) => (r.id === id ? { ...r, likes: r.likes + 1 } : r)) }
      )
    );
    try {
      await storiesFetch(`/public/comments/${id}/like`, { method: "POST" });
    } catch {}
  };

  const count = comments.reduce((n, c) => n + 1 + (c.replies?.length || 0), 0);

  return (
    <section className="mt-8 border-t border-gray-100 pt-5">
      <h2 className="flex items-center gap-2 text-sm font-black text-gray-900">
        <MessageCircle className="w-4 h-4 text-emerald-600" />
        Comments {count > 0 && <span className="text-gray-400 font-bold">({count})</span>}
      </h2>
      <p className="mt-1 text-[11px] text-gray-400">No account needed — just your name and phone number.</p>

      <div className="mt-3 rounded-2xl border border-gray-100 bg-gray-50/50 p-3">
        <CommentForm slug={slug} episodeId={episodeId} onPosted={load} />
      </div>

      {loading ? (
        <p className="py-6 text-center text-xs text-gray-400">Loading comments…</p>
      ) : comments.length === 0 ? (
        <p className="py-6 text-center text-xs text-gray-400">Be the first to comment.</p>
      ) : (
        <div className="mt-5 space-y-5">
          {comments.map((c) => (
            <CommentItem key={c.id} comment={c} slug={slug} episodeId={episodeId} liked={liked} onLike={onLike} onPosted={load} depth={0} />
          ))}
        </div>
      )}
    </section>
  );
}
