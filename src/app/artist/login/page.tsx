"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, LogIn, Music, UserPlus } from "lucide-react";
import { ARTIST_TOKEN_KEY } from "@/lib/d2f";

const inputClass =
  "w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-blue-500 outline-none text-sm text-gray-900 bg-white";
const labelClass = "block text-sm font-bold text-gray-700 mb-2";

const messageText = (data: any) =>
  (typeof data?.details === "string" && data.details) ||
  data?.error ||
  data?.message ||
  "Something went wrong. Please try again.";

export default function ArtistLoginPage() {
  const router = useRouter();
  const [tab, setTab] = useState<"login" | "register">("login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");

  const [stageName, setStageName] = useState("");
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    if (localStorage.getItem(ARTIST_TOKEN_KEY)) router.replace("/artist/dashboard");
  }, [router]);

  const done = (data: any) => {
    if (!data?.token) throw new Error(messageText(data));
    localStorage.setItem(ARTIST_TOKEN_KEY, data.token);
    localStorage.setItem("umunsi_artist_user", JSON.stringify(data.user || {}));
    router.replace("/artist/dashboard");
  };

  const login = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: identifier.trim(), password }),
      });
      await done(await res.json());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not log in");
    } finally {
      setBusy(false);
    }
  };

  const register = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) return setError("The two passwords do not match");
    setBusy(true);
    setError("");
    try {
      const local = email.split("@")[0].toLowerCase().replace(/[^a-z0-9._-]/g, "");
      const username = `${local || "artist"}_${Math.floor(1000 + Math.random() * 9000)}`;
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          email: email.trim(),
          password: newPassword,
          firstName: stageName.trim() || "Artist",
          lastName: "Umunsi",
        }),
      });
      await done(await res.json());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the account");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-gray-900">
      <header className="border-b border-gray-100 px-4 py-3">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/umunsi-logo.jpg" alt="Umunsi.com" className="h-9 w-auto" />
          </Link>
          <span className="text-xs font-bold uppercase tracking-wider text-gray-400">For artists</span>
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 py-10">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-blue-50 flex items-center justify-center mx-auto mb-4">
            <Music className="w-8 h-8 text-blue-600" />
          </div>
          <h1 className="text-2xl font-bold">Sell your music directly to fans</h1>
          <p className="text-sm text-gray-500 mt-2">
            Upload a full song or video, set your price, share one link. You keep 70% of every sale.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 mb-6">
          {(
            [
              { key: "login", label: "Log in", icon: LogIn },
              { key: "register", label: "Create account", icon: UserPlus },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setTab(item.key);
                setError("");
              }}
              className={`px-4 py-3 rounded-xl border-2 font-bold text-sm flex items-center justify-center gap-2 transition-colors ${
                tab === item.key ? "border-blue-600 bg-blue-50 text-blue-700" : "border-gray-200 text-gray-600 hover:border-gray-300"
              }`}
            >
              <item.icon className="w-4 h-4" />
              {item.label}
            </button>
          ))}
        </div>

        {tab === "login" ? (
          <form onSubmit={login} className="space-y-5">
            <div>
              <label className={labelClass} htmlFor="d2f-login-id">Email or username</label>
              <input
                id="d2f-login-id"
                className={inputClass}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                autoComplete="username"
                required
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="d2f-login-pw">Password</label>
              <input
                id="d2f-login-pw"
                type="password"
                className={inputClass}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </div>
            {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={busy}
              className="w-full px-6 py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              Log in
            </button>
          </form>
        ) : (
          <form onSubmit={register} className="space-y-5">
            <div>
              <label className={labelClass} htmlFor="d2f-reg-name">Stage name</label>
              <input
                id="d2f-reg-name"
                className={inputClass}
                value={stageName}
                onChange={(e) => setStageName(e.target.value)}
                maxLength={60}
                required
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="d2f-reg-email">Email</label>
              <input
                id="d2f-reg-email"
                type="email"
                className={inputClass}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="d2f-reg-pw">Password (6+ characters)</label>
              <input
                id="d2f-reg-pw"
                type="password"
                minLength={6}
                className={inputClass}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                required
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="d2f-reg-pw2">Confirm password</label>
              <input
                id="d2f-reg-pw2"
                type="password"
                minLength={6}
                className={inputClass}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                required
              />
            </div>
            {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={busy}
              className="w-full px-6 py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              Create my artist account
            </button>
            <p className="text-xs text-gray-400 text-center">
              Your artist profile is approved by Umunsi before you can upload music.
            </p>
          </form>
        )}
      </main>
    </div>
  );
}
