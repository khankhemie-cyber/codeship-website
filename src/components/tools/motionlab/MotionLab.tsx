"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { MOTION_GAMES, type MotionGame } from "@/lib/motionlab/list";

/**
 * Motion Lab is for instructors only. Children never sign in. Each instructor
 * signs in with their own account on an approved laptop, picks a game, and the
 * game opens full screen. The server re-checks the licence, instructor and
 * laptop every few minutes; if any is switched off, play stops.
 */

type Session = {
  ok: boolean;
  reason: string | null;
  owner: boolean;
  name: string | null;
  org: string | null;
  expires: string | null;
  device: { label: string; status: string } | null;
};
type View = "checking" | "signin" | "change" | "waiting" | "pick" | "play";
const RENEW_MS = 4 * 60 * 1000;

const input =
  "mt-1 w-full rounded-xl border-2 border-white/15 bg-white/5 px-3 py-2.5 text-base outline-none focus:border-[#F0D030]";
const primary =
  "mt-5 w-full rounded-full bg-[#F0D030] px-5 py-3 font-display text-lg font-extrabold text-[#001432] disabled:opacity-60";
const quiet = "text-sm font-bold text-white/60 underline-offset-4 hover:text-white hover:underline";

const WAITING: Record<string, string> = {
  device_pending: "This laptop is waiting for approval. Ask Khemie to approve it in Motion Lab admin, then refresh.",
  device_revoked: "This laptop is no longer approved for Motion Lab. Ask Khemie if you need it back.",
  licence_off: "Your Motion Lab licence isn't active right now. Ask Khemie to check the licence dates.",
  not_configured: "Motion Lab isn't set up on this site yet.",
};

export default function MotionLab() {
  const [view, setView] = useState<View>("checking");
  const [session, setSession] = useState<Session | null>(null);
  const [form, setForm] = useState({ email: "", password: "", device: "Classroom laptop", current: "", next: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [game, setGame] = useState<{ meta: MotionGame; html: string } | null>(null);
  const licence = useRef("");
  const frame = useRef<HTMLIFrameElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  const refresh = useCallback(async () => {
    try {
      const s = (await (await fetch("/api/motion-lab/session/", { cache: "no-store" })).json()) as Session;
      setSession(s);
      setView(s.ok ? "pick" : s.reason === "must_change" ? "change" : s.reason && WAITING[s.reason] ? "waiting" : "signin");
    } catch {
      setView("signin");
    }
  }, []);
  useEffect(() => {
    refresh();
  }, [refresh]);

  const stop = useCallback(
    (msg: string) => {
      frame.current?.contentWindow?.postMessage({ type: "ml-stop" }, "*");
      licence.current = "";
      setGame(null);
      setError(msg);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      refresh();
    },
    [refresh],
  );

  useEffect(() => {
    if (view !== "play") return;
    const t = setInterval(async () => {
      try {
        const r = await fetch("/api/motion-lab/renew/", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ licence: licence.current }),
        });
        const d = (await r.json()) as { ok?: boolean; licence?: string };
        if (!d.ok || !d.licence) throw new Error("renew");
        licence.current = d.licence;
      } catch {
        stop("Motion Lab stopped because the session or licence ended.");
      }
    }, RENEW_MS);
    return () => clearInterval(t);
  }, [view, stop]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  async function post(url: string, body: unknown) {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return { status: r.status, data: (await r.json().catch(() => ({}))) as { ok?: boolean; error?: string } };
  }

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { data } = await post("/api/motion-lab/login/", { email: form.email, password: form.password, device: form.device });
    setBusy(false);
    if (!data.ok) {
      setError(
        data.error === "locked"
          ? "Too many tries. Wait 15 minutes, then try again."
          : data.error === "not_configured"
            ? WAITING.not_configured
            : "That email and password don't match an active instructor account.",
      );
      return;
    }
    setForm({ ...form, current: form.password, password: "" });
    refresh();
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { data } = await post("/api/motion-lab/password/", { current: form.current, next: form.next });
    setBusy(false);
    if (!data.ok) {
      setError(data.error === "weak" ? "Use at least 10 characters." : "Your current password didn't match.");
      return;
    }
    setForm({ ...form, current: "", next: "" });
    refresh();
  }

  async function signOut() {
    await post("/api/motion-lab/logout/", {});
    setError("");
    refresh();
  }

  async function open(meta: MotionGame) {
    setBusy(true);
    setError("");
    try {
      stage.current?.requestFullscreen?.().catch(() => {});
      const r = await fetch(`/api/motion-lab/game/?id=${meta.id}`, { cache: "no-store" });
      const d = (await r.json()) as { ok?: boolean; html?: string; licence?: string };
      if (r.status === 401) return stop("Please sign in again.");
      if (!d.ok || !d.html || !d.licence) throw new Error("load");
      licence.current = d.licence;
      setGame({ meta, html: d.html });
      setView("play");
    } catch {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      setError("The game couldn't load. Check the connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div ref={stage} className="min-h-[100dvh] bg-[#000a1e] text-[#E6EDF7]">
      {view === "play" && game ? (
        <>
          <iframe
            ref={frame}
            title={game.meta.title}
            srcDoc={game.html}
            allow="camera; autoplay; fullscreen"
            className="fixed inset-0 h-full w-full border-0"
          />
          <button
            type="button"
            onClick={() => {
              if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
              setView("pick");
            }}
            className="fixed bottom-3 right-3 z-10 rounded-full bg-black/30 px-3 py-1.5 text-xs font-bold text-white/60 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F0D030]"
          >
            Games
          </button>
        </>
      ) : (
        <div className="flex min-h-[100dvh] flex-col">
          <header className="flex items-center gap-3 border-b border-white/10 bg-[#001432] px-4 py-2">
            <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-lg bg-white shadow-sm">
              <span className="block h-7 w-6 bg-no-repeat" style={{ backgroundImage: "url(/logo-header.png)", backgroundSize: "auto 100%", backgroundPosition: "left center" }} />
            </span>
            <h1 className="font-display text-lg font-extrabold tracking-tight sm:text-xl">
              CODEship <span className="text-[#F0D030]">Motion Lab</span>
            </h1>
            <div className="ml-auto flex items-center gap-4">
              {session?.owner && (
                <Link href="/tools/motion-lab/admin/" className={quiet}>
                  Admin
                </Link>
              )}
              {session?.name && (
                <button type="button" onClick={signOut} className={quiet}>
                  Sign out
                </button>
              )}
            </div>
          </header>
          <main className="flex flex-1 items-start justify-center px-4 py-10 sm:items-center">
            {view === "checking" && <div aria-busy="true" />}

            {view === "signin" && (
              <form onSubmit={signIn} className="w-full max-w-md">
                <p className="text-xs font-extrabold uppercase tracking-[0.25em] text-[#F0D030]">Instructors only</p>
                <h2 className="mt-1 font-display text-3xl font-extrabold">Movement games for class</h2>
                <p className="mt-2 text-[15px] text-white/70">Sign in with your own instructor account. Children never need one.</p>
                <label htmlFor="ml-email" className="mt-6 block text-sm font-bold">Email</label>
                <input id="ml-email" type="email" autoComplete="username" value={form.email} onChange={set("email")} className={input} required />
                <label htmlFor="ml-pw" className="mt-4 block text-sm font-bold">Password</label>
                <input id="ml-pw" type="password" autoComplete="current-password" value={form.password} onChange={set("password")} className={input} required />
                <label htmlFor="ml-dev" className="mt-4 block text-sm font-bold">Name for this laptop</label>
                <input id="ml-dev" type="text" maxLength={60} value={form.device} onChange={set("device")} className={input} />
                <p className="mt-1 text-xs text-white/50">A new laptop needs Khemie&apos;s approval once.</p>
                {error && <p role="alert" className="mt-3 text-sm text-[#FCA5A5]">{error}</p>}
                <button type="submit" disabled={busy} className={primary}>
                  {busy ? "Checking…" : "Sign in"}
                </button>
              </form>
            )}

            {view === "change" && (
              <form onSubmit={changePassword} className="w-full max-w-md">
                <h2 className="font-display text-3xl font-extrabold">Choose your own password</h2>
                <p className="mt-2 text-[15px] text-white/70">Replace the temporary password Khemie gave you. Use at least 10 characters.</p>
                <label htmlFor="ml-cur" className="mt-6 block text-sm font-bold">Temporary password</label>
                <input id="ml-cur" type="password" autoComplete="current-password" value={form.current} onChange={set("current")} className={input} required />
                <label htmlFor="ml-new" className="mt-4 block text-sm font-bold">New password</label>
                <input id="ml-new" type="password" autoComplete="new-password" minLength={10} value={form.next} onChange={set("next")} className={input} required />
                {error && <p role="alert" className="mt-3 text-sm text-[#FCA5A5]">{error}</p>}
                <button type="submit" disabled={busy} className={primary}>
                  {busy ? "Saving…" : "Save password"}
                </button>
              </form>
            )}

            {view === "waiting" && session?.reason && (
              <div className="w-full max-w-md">
                <h2 className="font-display text-3xl font-extrabold">Almost there</h2>
                <p className="mt-3 text-[15px] text-white/80">{WAITING[session.reason]}</p>
                {session.device && <p className="mt-2 text-sm text-white/50">This laptop: {session.device.label}</p>}
                <button type="button" onClick={refresh} className={primary}>
                  Check again
                </button>
              </div>
            )}

            {view === "pick" && (
              <div className="w-full max-w-4xl">
                <h2 className="font-display text-3xl font-extrabold">Choose a game</h2>
                <p className="mt-1 text-[15px] text-white/70">
                  It opens full screen. Hold the gear in the game for players, levels and the camera.
                  {session?.org && session.expires && ` Licence: ${session.org}, active to ${session.expires}.`}
                </p>
                {error && <p role="alert" className="mt-3 text-sm text-[#FCA5A5]">{error}</p>}
                <ul className="mt-6 grid gap-4 sm:grid-cols-3">
                  {MOTION_GAMES.map((g) => (
                    <li key={g.id}>
                      <button
                        type="button"
                        disabled={!g.ready || busy}
                        onClick={() => open(g)}
                        className="flex h-full w-full flex-col rounded-2xl border-2 border-white/10 bg-white/5 p-5 text-left transition hover:border-[#F0D030] disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F0D030]"
                      >
                        <span className="font-display text-xl font-extrabold">{g.title}</span>
                        <span className="mt-1 text-sm text-[#F0D030]">{g.concept}</span>
                        <span className="mt-3 text-xs text-white/60">{g.ready ? `${g.players} players` : "Coming soon"}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </main>
        </div>
      )}
    </div>
  );
}
