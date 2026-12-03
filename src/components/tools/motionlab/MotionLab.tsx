"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MOTION_GAMES, type MotionGame } from "@/lib/motionlabGames";

/**
 * Motion Lab is instructor-only. Children never sign in: the instructor signs
 * in once per device, picks a game, and the game opens full screen. The game
 * itself comes from the server only after the instructor check, with a licence
 * that is renewed every few minutes; if renewal fails, play stops.
 */

type Status = "checking" | "signin" | "pick" | "play";
const RENEW_MS = 4 * 60 * 1000;

export default function MotionLab() {
  const [status, setStatus] = useState<Status>("checking");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [game, setGame] = useState<{ meta: MotionGame; html: string } | null>(null);
  const licence = useRef<string>("");
  const frame = useRef<HTMLIFrameElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/motion-lab/session/", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { ok?: boolean }) => setStatus(d.ok ? "pick" : "signin"))
      .catch(() => setStatus("signin"));
  }, []);

  const stop = useCallback((msg: string) => {
    frame.current?.contentWindow?.postMessage({ type: "ml-stop" }, "*");
    licence.current = "";
    setGame(null);
    setError(msg);
    setStatus("signin");
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }, []);

  // Renew the licence quietly while a game is open.
  useEffect(() => {
    if (status !== "play") return;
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
        stop("Your session ended. Sign in again to keep playing.");
      }
    }, RENEW_MS);
    return () => clearInterval(t);
  }, [status, stop]);

  // Escape returns the instructor to the game list.
  useEffect(() => {
    if (status !== "play") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.fullscreenElement) setStatus("pick");
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [status]);

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/quizzes/instructor-login/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!r.ok) throw new Error(String(r.status));
      setPassword("");
      setStatus("pick");
    } catch {
      setError("That password didn't work. Check with Khemie for the instructor password.");
    } finally {
      setBusy(false);
    }
  }

  async function open(meta: MotionGame) {
    setBusy(true);
    setError("");
    try {
      stage.current?.requestFullscreen?.().catch(() => {});
      const r = await fetch(`/api/motion-lab/game/?id=${meta.id}`, { cache: "no-store" });
      const d = (await r.json()) as { ok?: boolean; html?: string; licence?: string; error?: string };
      if (r.status === 401) return stop("Please sign in again.");
      if (!d.ok || !d.html || !d.licence) throw new Error(d.error ?? "load");
      licence.current = d.licence;
      setGame({ meta, html: d.html });
      setStatus("play");
    } catch {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      setError("The game couldn't load. Check the connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div ref={stage} className="min-h-[100dvh] bg-[#000a1e] text-[#E6EDF7]">
      {status === "play" && game ? (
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
              setStatus("pick");
            }}
            className="fixed bottom-3 right-3 z-10 rounded-full bg-black/30 px-3 py-1.5 text-xs font-bold text-white/60 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F0D030]"
          >
            Games
          </button>
        </>
      ) : (
        <div className="flex min-h-[100dvh] flex-col">
          <header className="flex items-center gap-2 border-b border-white/10 bg-[#001432] px-4 py-2">
            <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-lg bg-white shadow-sm">
              <span className="block h-7 w-6 bg-no-repeat" style={{ backgroundImage: "url(/logo-header.png)", backgroundSize: "auto 100%", backgroundPosition: "left center" }} />
            </span>
            <h1 className="font-display text-lg font-extrabold tracking-tight sm:text-xl">
              CODEship <span className="text-[#F0D030]">Motion Lab</span>
            </h1>
          </header>
          <main className="flex flex-1 items-start justify-center px-4 py-10 sm:items-center">
            {status === "checking" && <div aria-busy="true" />}
            {status === "signin" && (
              <form onSubmit={signIn} className="w-full max-w-md">
                <p className="text-xs font-extrabold uppercase tracking-[0.25em] text-[#F0D030]">Instructors only</p>
                <h2 className="mt-1 font-display text-3xl font-extrabold">Movement games for class</h2>
                <p className="mt-2 text-[15px] text-white/70">Sign in once on this device. Children never need an account.</p>
                <label htmlFor="ml-pw" className="mt-6 block text-sm font-bold">Instructor password</label>
                <input
                  id="ml-pw"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 w-full rounded-xl border-2 border-white/15 bg-white/5 px-3 py-2.5 text-base outline-none focus:border-[#F0D030]"
                  required
                />
                {error && <p role="alert" className="mt-2 text-sm text-[#FCA5A5]">{error}</p>}
                <button type="submit" disabled={busy} className="mt-4 w-full rounded-full bg-[#F0D030] px-5 py-3 font-display text-lg font-extrabold text-[#001432] disabled:opacity-60">
                  {busy ? "Checking…" : "Sign in"}
                </button>
              </form>
            )}
            {status === "pick" && (
              <div className="w-full max-w-4xl">
                <h2 className="font-display text-3xl font-extrabold">Choose a game</h2>
                <p className="mt-1 text-[15px] text-white/70">It opens full screen. Hold the gear in the game for players, levels and the camera.</p>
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
