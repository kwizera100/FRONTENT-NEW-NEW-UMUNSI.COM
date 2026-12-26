"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, Loader2, LogIn, UserPlus } from "lucide-react";

const WRITER_TOKEN_KEY = "umunsi_writer_token";
const WRITER_USER_KEY = "umunsi_writer_user";

const inputClass =
  "w-full px-4 py-3 rounded-xl border border-gray-300 focus:border-emerald-500 outline-none text-sm text-gray-900 bg-white";
const labelClass = "block text-sm font-bold text-gray-700 mb-2";

const messageText = (data: any) =>
  (typeof data?.details === "string" && data.details) ||
  data?.error ||
  data?.message ||
  "Something went wrong. Please try again.";

export default function WriterLoginPage() {
  const router = useRouter();
  const [tab, setTab] = useState<"login" | "register">("login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");

  const [penName, setPenName] = useState("");
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    if (localStorage.getItem(WRITER_TOKEN_KEY)) router.replace("/writer/stories");
  }, [router]);

  const done = (data: any) => {
    if (!data?.token) throw new Error(messageText(data));
    localStorage.setItem(WRITER_TOKEN_KEY, data.token);
    localStorage.setItem(WRITER_USER_KEY, JSON.stringify(data.user || {}));
    router.replace("/writer/stories");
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
      const username = `${local || "writer"}_${Math.floor(1000 + Math.random() * 9000)}`;
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          email: email.trim(),
          password: newPassword,
          firstName: penName.trim() || "Writer",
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
    <div className="min-h-screen bg-[#f6f7f4] text-gray-900">
      <div className="max-w-md mx-auto bg-white min-h-screen shadow-xl">
        <header className="flex items-center gap-2.5 px-4 pt-4 pb-2 border-b border-gray-50">
          <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black text-lg">M</div>
          <div>
            <p className="font-black text-gray-900 leading-tight">MICHOU</p>
            <p className="text-[10px] font-semibold tracking-[0.2em] text-emerald-700 uppercase">The Story Teller</p>
          </div>
        </header>

        <main className="px-5 py-10">
          <div className="text-center mb-8">
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 flex items-center justify-center mx-auto mb-4">
              <BookOpen className="w-8 h-8 text-emerald-600" />
            </div>
            <h1 className="text-2xl font-black">Writer&apos;s panel</h1>
            <p className="text-sm text-gray-500 mt-2">
              Publish your stories, set your price, and see the readers who paid.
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
                onClick={() => { setTab(item.key); setError(""); }}
                className={`px-4 py-3 rounded-xl border-2 font-bold text-sm flex items-center justify-center gap-2 transition-colors ${
                  tab === item.key ? "border-emerald-600 bg-emerald-50 text-emerald-700" : "border-gray-200 text-gray-600 hover:border-gray-300"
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
                <label className={labelClass} htmlFor="w-login-id">Email or username</label>
                <input id="w-login-id" className={inputClass} value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoComplete="username" required />
              </div>
              <div>
                <label className={labelClass} htmlFor="w-login-pw">Password</label>
                <input id="w-login-pw" type="password" className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
              </div>
              {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
              <button type="submit" disabled={busy} className="w-full px-6 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
                {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                Log in
              </button>
            </form>
          ) : (
            <form onSubmit={register} className="space-y-5">
              <div>
                <label className={labelClass} htmlFor="w-reg-name">Pen name</label>
                <input id="w-reg-name" className={inputClass} value={penName} onChange={(e) => setPenName(e.target.value)} maxLength={60} required />
              </div>
              <div>
                <label className={labelClass} htmlFor="w-reg-email">Email</label>
                <input id="w-reg-email" type="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
              </div>
              <div>
                <label className={labelClass} htmlFor="w-reg-pw">Password (6+ characters)</label>
                <input id="w-reg-pw" type="password" minLength={6} className={inputClass} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" required />
              </div>
              <div>
                <label className={labelClass} htmlFor="w-reg-pw2">Confirm password</label>
                <input id="w-reg-pw2" type="password" minLength={6} className={inputClass} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} autoComplete="new-password" required />
              </div>
              {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
              <button type="submit" disabled={busy} className="w-full px-6 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition-colors disabled:opacity-60 flex items-center justify-center gap-2">
                {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                Create my writer account
              </button>
            </form>
          )}

          <p className="mt-6 text-center text-xs text-gray-400">
            <Link href="/stories" className="text-emerald-700 font-semibold">← Back to stories</Link>
          </p>
        </main>
      </div>
    </div>
  );
}

