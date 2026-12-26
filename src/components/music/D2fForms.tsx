"use client";

import { useRef, useState } from "react";
import { Check, Copy, Disc3, Image as ImageIcon, ListMusic, Loader2, Music, Plus, Upload, Video, X } from "lucide-react";
import { d2fFetch, d2fUpload } from "@/lib/d2f";

export const inputClass =
  "w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-blue-500 outline-none text-sm text-gray-900 bg-white";
export const labelClass = "block text-sm font-bold text-gray-700 mb-2";
export const primaryButton =
  "px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-colors disabled:opacity-60 flex items-center justify-center gap-2";
export const secondaryButton =
  "px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-lg text-sm transition-colors disabled:opacity-60";

export function CopyButton({ text, label = "Copy link" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {}
      }}
      className={`${secondaryButton} inline-flex items-center gap-1.5`}
    >
      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
      {copied ? "Copied" : label}
    </button>
  );
}

// Dashed upload box. Uploads the picked image and reports its public URL.
export function ImagePicker({
  token,
  value,
  onChange,
  label,
  round = false,
}: {
  token: string;
  value: string;
  onChange: (url: string) => void;
  label: string;
  round?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    setProgress(0);
    try {
      const result = await d2fUpload(file, "image", token, setProgress);
      onChange(result.url || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setProgress(null);
    }
  };

  return (
    <div>
      <span className={labelClass}>{label}</span>
      <div className="border-2 border-dashed border-gray-300 rounded-xl p-5 text-center hover:border-blue-400 transition-colors">
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={value}
            alt=""
            className={`mx-auto mb-3 object-cover object-top ${round ? "w-24 h-24 rounded-full" : "w-40 h-40 rounded-xl"}`}
          />
        ) : (
          <ImageIcon className="w-10 h-10 text-gray-400 mx-auto mb-3" />
        )}
        <button type="button" disabled={progress !== null} onClick={() => input.current?.click()} className={secondaryButton}>
          {progress !== null ? `Uploading... ${progress}%` : value ? "Change image" : "Upload image"}
        </button>
        <p className="text-xs text-gray-400 mt-2">JPG, PNG or WEBP</p>
      </div>
      {error && <p className="text-sm font-semibold text-red-600 mt-2">{error}</p>}
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          pick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </div>
  );
}

// Stage name, photo and bio. Used by the artist (own profile) and by the
// admin (creating a profile on an artist's behalf, with an optional login email).
export function ArtistProfileForm({
  token,
  endpoint,
  initial,
  withEmail = false,
  submitLabel,
  onSaved,
}: {
  token: string;
  endpoint: string;
  initial?: { stageName: string; bio: string; photoUrl: string };
  withEmail?: boolean;
  submitLabel: string;
  onSaved: () => void;
}) {
  const [stageName, setStageName] = useState(initial?.stageName || "");
  const [bio, setBio] = useState(initial?.bio || "");
  const [photoUrl, setPhotoUrl] = useState(initial?.photoUrl || "");
  const [email, setEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      await d2fFetch(endpoint, { method: "POST", token, body: { stageName, bio, photoUrl, ...(withEmail ? { email } : {}) } });
      setMessage({ ok: true, text: "Saved." });
      if (!initial) {
        setStageName("");
        setBio("");
        setPhotoUrl("");
        setEmail("");
      }
      onSaved();
    } catch (err) {
      setMessage({ ok: false, text: err instanceof Error ? err.message : "Could not save" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <ImagePicker token={token} value={photoUrl} onChange={setPhotoUrl} label="Profile photo" round />
      <div>
        <label className={labelClass} htmlFor="d2f-stage-name">Stage name</label>
        <input id="d2f-stage-name" className={inputClass} value={stageName} onChange={(e) => setStageName(e.target.value)} maxLength={60} required />
      </div>
      <div>
        <label className={labelClass} htmlFor="d2f-bio">Short bio</label>
        <textarea id="d2f-bio" className={`${inputClass} resize-none`} rows={4} value={bio} onChange={(e) => setBio(e.target.value)} maxLength={600} />
        <p className="text-xs text-gray-400 mt-1">{bio.length}/600</p>
      </div>
      {withEmail && (
        <div>
          <label className={labelClass} htmlFor="d2f-artist-email">Artist login email (optional)</label>
          <input
            id="d2f-artist-email"
            type="email"
            className={inputClass}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Leave empty if the artist has no account yet"
          />
          <p className="text-xs text-gray-400 mt-1">
            Links this profile to an account that already registered, so the artist can open the dashboard and withdraw.
          </p>
        </div>
      )}
      {message && <p className={`text-sm font-semibold ${message.ok ? "text-green-700" : "text-red-600"}`}>{message.text}</p>}
      <button type="submit" disabled={saving} className={primaryButton}>
        {saving && <Loader2 className="w-4 h-4 animate-spin" />}
        {submitLabel}
      </button>
    </form>
  );
}

// Upload a new pre-sale release: full audio or video, cover art, price, end date.
export function ReleaseForm({ token, endpoint, onCreated }: { token: string; endpoint: string; onCreated: () => void }) {
  const mediaInput = useRef<HTMLInputElement>(null);
  const [mediaType, setMediaType] = useState<"AUDIO" | "VIDEO">("AUDIO");
  const [releaseKind, setReleaseKind] = useState<"SINGLE" | "EP" | "ALBUM">("SINGLE");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [priceRwf, setPriceRwf] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [externalUrl, setExternalUrl] = useState("");
  const [media, setMedia] = useState<File | null>(null);
  const [tracks, setTracks] = useState<{ key: number; title: string; file: File | null }[]>([
    { key: 0, title: "", file: null },
    { key: 1, title: "", file: null },
    { key: 2, title: "", file: null },
  ]);
  const [progress, setProgress] = useState<number | null>(null);
  const [progressText, setProgressText] = useState("");
  const [error, setError] = useState("");
  const [createdLink, setCreatedLink] = useState("");

  const busy = progress !== null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setCreatedLink("");
    const isMulti = releaseKind !== "SINGLE";
    const minTracks = releaseKind === "EP" ? 3 : 4;
    if (!isMulti && !media) return setError(`Choose the full ${mediaType === "VIDEO" ? "video" : "audio"} file`);
    if (isMulti) {
      const filled = tracks.filter((t) => t.title.trim() || t.file);
      if (filled.length < minTracks) return setError(releaseKind === "EP" ? "An EP needs at least 3 tracks" : "An album needs at least 4 tracks");
      for (let i = 0; i < filled.length; i += 1) {
        const t = filled[i];
        if (!t.title.trim()) return setError(`Track ${i + 1} needs a title`);
        if (!t.file) return setError(`Choose the ${mediaType === "VIDEO" ? "video" : "audio"} file for "${t.title.trim()}"`);
      }
    }
    if (!coverUrl) return setError("Upload the cover art");
    const ends = new Date(endsAt);
    if (Number.isNaN(ends.getTime()) || ends.getTime() <= Date.now()) return setError("Choose a pre-sale end date in the future");

    setProgress(0);
    try {
      let body: Record<string, unknown>;
      if (isMulti) {
        const filled = tracks.filter((t) => t.title.trim() && t.file);
        const uploaded: { uploadId: string; title: string }[] = [];
        for (let i = 0; i < filled.length; i += 1) {
          const t = filled[i];
          setProgressText(`Uploading track ${i + 1} of ${filled.length} - ${t.title.trim()}`);
          const upload = await d2fUpload(t.file as File, mediaType === "VIDEO" ? "video" : "audio", token, setProgress);
          uploaded.push({ uploadId: upload.uploadId || "", title: t.title.trim() });
        }
        body = {
          title,
          description,
          mediaType,
          releaseKind,
          coverUrl,
          priceRwf: Number(priceRwf),
          presaleEndsAt: ends.toISOString(),
          externalUrl,
          tracks: uploaded,
        };
      } else {
        setProgressText(`Uploading ${mediaType === "VIDEO" ? "video" : "audio"} file`);
        const upload = await d2fUpload(media as File, mediaType === "VIDEO" ? "video" : "audio", token, setProgress);
        body = {
          title,
          description,
          mediaType,
          releaseKind,
          coverUrl,
          priceRwf: Number(priceRwf),
          presaleEndsAt: ends.toISOString(),
          externalUrl,
          mediaUploadId: upload.uploadId,
        };
      }
      setProgressText("Finishing up...");
      const data = await d2fFetch<{ path: string }>(endpoint, {
        method: "POST",
        token,
        body,
      });
      setCreatedLink(`${window.location.origin}${data.path}`);
      setTitle("");
      setDescription("");
      setCoverUrl("");
      setPriceRwf("");
      setEndsAt("");
      setExternalUrl("");
      setMedia(null);
      setTracks([
        { key: Date.now(), title: "", file: null },
        { key: Date.now() + 1, title: "", file: null },
        { key: Date.now() + 2, title: "", file: null },
      ]);
      onCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setProgress(null);
      setProgressText("");
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <span className={labelClass}>What are you selling?</span>
        <div className="grid grid-cols-2 gap-3">
          {(["AUDIO", "VIDEO"] as const).map((type) => (
            <button
              key={type}
              type="button"
              disabled={busy}
              onClick={() => {
                setMediaType(type);
                setMedia(null);
              }}
              className={`px-4 py-3 rounded-xl border-2 font-bold text-sm flex items-center justify-center gap-2 transition-colors ${
                mediaType === type ? "border-blue-600 bg-blue-50 text-blue-700" : "border-gray-200 text-gray-600 hover:border-gray-300"
              }`}
            >
              {type === "AUDIO" ? <Music className="w-4 h-4" /> : <Video className="w-4 h-4" />}
              {type === "AUDIO" ? "Audio" : "Video"}
            </button>
          ))}
        </div>
      </div>

      <div>
        <span className={labelClass}>Release type</span>
        <div className="grid grid-cols-3 gap-3">
          {([
            { value: "SINGLE", label: "Single", icon: Music },
            { value: "EP", label: "EP", icon: ListMusic },
            { value: "ALBUM", label: "Album", icon: Disc3 },
          ] as const).map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              disabled={busy}
              onClick={() => setReleaseKind(value)}
              className={`px-3 py-3 rounded-xl border-2 font-bold text-sm flex items-center justify-center gap-2 transition-colors ${
                releaseKind === value ? "border-blue-600 bg-blue-50 text-blue-700" : "border-gray-200 text-gray-600 hover:border-gray-300"
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>
        <p className="text-xs text-gray-400 mt-2">
          {releaseKind === "EP"
            ? "An EP is 3 to 10 tracks - upload each song as its own file below."
            : releaseKind === "ALBUM"
              ? "An album is 4 to 40 tracks - upload each song as its own file below."
              : "One song or one video file."}
        </p>
      </div>

      <div>
        <label className={labelClass} htmlFor="d2f-title">Song title</label>
        <input id="d2f-title" className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} required />
      </div>

      <div>
        <label className={labelClass} htmlFor="d2f-description">Message to fans (optional)</label>
        <textarea
          id="d2f-description"
          className={`${inputClass} resize-none`}
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={1000}
        />
      </div>

      {releaseKind === "SINGLE" ? (
        <div>
          <span className={labelClass}>{mediaType === "VIDEO" ? "Full video (MP4)" : "Full audio (MP3, WAV or M4A)"}</span>
          <div className="border-2 border-dashed border-gray-300 rounded-xl p-5 text-center hover:border-blue-400 transition-colors">
            <Upload className="w-10 h-10 text-gray-400 mx-auto mb-3" />
            {media && (
              <p className="text-sm font-semibold text-gray-700 mb-2 break-all">
                {media.name} ({(media.size / (1024 * 1024)).toFixed(1)} MB)
              </p>
            )}
            <button type="button" disabled={busy} onClick={() => mediaInput.current?.click()} className={secondaryButton}>
              {media ? "Change file" : "Choose file"}
            </button>
            <p className="text-xs text-gray-400 mt-2">
              {mediaType === "VIDEO" ? "Up to 1 GB." : "Up to 300 MB."} Fans can only stream it after paying.
            </p>
          </div>
          <input
            ref={mediaInput}
            type="file"
            accept={mediaType === "VIDEO" ? "video/mp4,.mp4" : "audio/mpeg,audio/wav,audio/x-wav,audio/mp4,.mp3,.wav,.m4a"}
            className="hidden"
            onChange={(e) => {
              setMedia(e.target.files?.[0] || null);
              e.target.value = "";
            }}
          />
        </div>
      ) : (
        <div>
          <span className={labelClass}>
            Tracks ({mediaType === "VIDEO" ? "MP4 videos" : "MP3, WAV or M4A audio"}) - {releaseKind === "EP" ? "3 to 10" : "4 to 40"} tracks
          </span>
          <div className="space-y-3">
            {tracks.map((track, i) => (
              <div key={track.key} className="rounded-xl border border-gray-200 p-3 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black text-gray-400 w-6 shrink-0">{i + 1}.</span>
                  <input
                    className={inputClass}
                    placeholder={`Track ${i + 1} title`}
                    value={track.title}
                    disabled={busy}
                    maxLength={120}
                    onChange={(e) =>
                      setTracks((prev) => prev.map((t) => (t.key === track.key ? { ...t, title: e.target.value } : t)))
                    }
                  />
                  {tracks.length > 1 && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setTracks((prev) => prev.filter((t) => t.key !== track.key))}
                      className="p-2 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 shrink-0"
                      aria-label="Remove track"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <label
                  className={`flex items-center gap-2 rounded-lg border-2 border-dashed px-3 py-2.5 text-sm cursor-pointer transition-colors ${
                    track.file ? "border-green-300 bg-green-50 text-green-800" : "border-gray-200 text-gray-500 hover:border-blue-400"
                  } ${busy ? "opacity-50 pointer-events-none" : ""}`}
                >
                  <Upload className="w-4 h-4 shrink-0" />
                  <span className="truncate font-semibold">
                    {track.file ? `${track.file.name} (${(track.file.size / (1024 * 1024)).toFixed(1)} MB)` : "Choose file"}
                  </span>
                  <input
                    type="file"
                    className="hidden"
                    disabled={busy}
                    accept={mediaType === "VIDEO" ? "video/mp4,.mp4" : "audio/mpeg,audio/wav,audio/x-wav,audio/mp4,.mp3,.wav,.m4a"}
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null;
                      setTracks((prev) => prev.map((t) => (t.key === track.key ? { ...t, file } : t)));
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
            ))}
            {tracks.length < 40 && (
              <button
                type="button"
                disabled={busy}
                onClick={() => setTracks((prev) => [...prev, { key: Date.now(), title: "", file: null }])}
                className="w-full rounded-xl border-2 border-dashed border-blue-300 text-blue-600 font-bold text-sm py-3 flex items-center justify-center gap-2 hover:bg-blue-50 transition-colors"
              >
                <Plus className="w-4 h-4" /> Upload another track
              </button>
            )}
          </div>
        </div>
      )}

      <ImagePicker token={token} value={coverUrl} onChange={setCoverUrl} label="Cover art (shown when the link is shared)" />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={labelClass} htmlFor="d2f-price">Price (RWF)</label>
          <input
            id="d2f-price"
            type="number"
            inputMode="numeric"
            min={100}
            max={500000}
            step={1}
            className={inputClass}
            value={priceRwf}
            onChange={(e) => setPriceRwf(e.target.value)}
            placeholder="1000"
            required
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="d2f-ends">Pre-sale ends</label>
          <input id="d2f-ends" type="datetime-local" className={inputClass} value={endsAt} onChange={(e) => setEndsAt(e.target.value)} required />
        </div>
      </div>

      <div>
        <label className={labelClass} htmlFor="d2f-external">Link after the pre-sale (YouTube, Spotify...) (optional)</label>
        <input
          id="d2f-external"
          type="url"
          className={inputClass}
          value={externalUrl}
          onChange={(e) => setExternalUrl(e.target.value)}
          placeholder="https://"
        />
        <p className="text-xs text-gray-400 mt-1">
          When the pre-sale ends the full file is deleted and the Buy button becomes this link. You can add it later.
        </p>
      </div>

      {busy && (
        <div>
          <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
            <div className="h-full bg-blue-600 transition-all" style={{ width: `${progress}%` }} />
          </div>
          <p className="text-xs text-gray-500 mt-1">{progressText || "Uploading"}... {progress}%. Keep this page open.</p>
        </div>
      )}
      {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
      {createdLink && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-4 space-y-2">
          <p className="text-sm font-bold text-green-800">Your pre-sale is live. Share this link with fans:</p>
          <p className="text-sm font-mono break-all text-gray-800">{createdLink}</p>
          <CopyButton text={createdLink} />
        </div>
      )}
      <button type="submit" disabled={busy} className={primaryButton}>
        {busy && <Loader2 className="w-4 h-4 animate-spin" />}
        Publish pre-sale and get link
      </button>
    </form>
  );
}
