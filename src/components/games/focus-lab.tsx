"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  FOCUS_CATALOG,
  FOCUS_FREE_LEVELS,
  focusPayload,
  focusScripts,
  runFocus,
  scoreFocus,
  type FocusLevel,
  type FocusRun,
  type FocusScore,
} from "@/lib/games/focus";
import { countLines, friendlyError, guardLoops, runInWorker } from "@/lib/games/sandbox";
import { completeLevel, earnBadge, getProgress, starsFor, useProgress } from "@/lib/games/progress";
import { ArcadeTopBar, Confetti, Modal, Pill, RewardLayer, Stars, celebrate, useDevFact } from "./arcade-kit";
import { CodeEditor, highlight, type CodeEditorHandle } from "./code-editor";
import { FREE_LEVELS, LockBadge, UnlockModal, useLevelAccess, usePaidLevels } from "./level-lock";
import { Art, ArtText, StarIcon } from "./art";

const COMMANDS = ["display", "beep", "on"];

function storageGet(key: string) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
function storageSet(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
}

/** Runs the student's code for each script of button presses, in a throwaway worker. */
function runScripts(level: FocusLevel, code: string, scripts: string[][]): Promise<FocusRun[]> {
  const timeout = (): FocusRun[] =>
    scripts.map(() => ({ screens: [], beeps: 0, unwired: [], vars: {}, error: { stop: "timeout", message: "" } }));
  return runInWorker(runFocus, focusPayload(level, guardLoops(code), scripts), timeout);
}

/* ------------------------------------------------------------------ */
/* Gadget                                                               */
/* ------------------------------------------------------------------ */

function Gadget({
  level,
  screen,
  live,
  beepKey,
  busy,
  onPress,
}: {
  level: FocusLevel;
  screen: string | null;
  live: boolean;
  beepKey: number;
  busy: boolean;
  onPress: (id: string) => void;
}) {
  const reduce = useReducedMotion();
  return (
    <div className="mx-auto w-full max-w-md rounded-[2rem] border-4 border-white bg-gradient-to-b from-[#C9D8F0] to-[#9CB5DD] p-4 shadow-[0_20px_50px_-25px_rgba(0,21,50,0.45)]">
      <div className="flex items-center justify-between px-1 pb-2">
        <span className="text-[10px] font-extrabold uppercase tracking-[0.25em] text-[#2E3246]/70">Focus station</span>
        <span className="flex items-center gap-1.5">
          <motion.span
            key={beepKey}
            initial={beepKey && !reduce ? { scale: 1.8, opacity: 1 } : false}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.4 }}
            className={`h-3 w-3 rounded-full ${live ? "bg-emerald-400 shadow-[0_0_10px_2px_rgba(52,211,153,0.7)]" : "bg-[#2E3246]/40"}`}
            aria-hidden
          />
          <span className="text-[10px] font-bold text-[#2E3246]/70">{live ? "ON" : "OFF"}</span>
        </span>
      </div>
      <div
        className="keep-dark relative flex min-h-[110px] items-center justify-center overflow-hidden rounded-2xl border-4 border-[#2E3246] bg-[#0f1a14] px-3 py-4 text-center"
        role="status"
        aria-live="polite"
        aria-label="Gadget screen"
      >
        {beepKey ? (
          <motion.span
            key={`b${beepKey}`}
            initial={{ opacity: reduce ? 0 : 0.6 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
            className="pointer-events-none absolute inset-0 bg-emerald-300"
            aria-hidden
          />
        ) : null}
        <span className="break-words font-mono text-2xl font-bold text-emerald-300 [text-shadow:0_0_12px_rgba(110,231,183,0.6)] sm:text-3xl">
          {screen === null ? <span className="text-base text-emerald-300/40">Press ▶ Run to power up</span> : screen === "" ? <span className="text-emerald-300/30">_</span> : screen}
        </span>
      </div>
      {level.buttons.length ? (
        <div className="mt-4 flex flex-wrap justify-center gap-2" role="group" aria-label="Gadget buttons">
          {level.buttons.map((b) => (
            <motion.button
              key={b.id}
              type="button"
              disabled={!live || busy}
              onClick={() => onPress(b.id)}
              whileTap={live ? { scale: 0.92, y: 2 } : undefined}
              className="focus-ring min-w-[96px] rounded-xl border-b-4 border-[#B8860B] bg-amber px-3 py-2.5 text-sm font-extrabold text-navy shadow transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
              aria-label={`${b.label} button (event "${b.id}")`}
            >
              {b.label}
            </motion.button>
          ))}
        </div>
      ) : (
        <p className="mt-3 text-center text-xs font-semibold text-[#2E3246]/70">This gadget has no buttons yet.</p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Level select                                                         */
/* ------------------------------------------------------------------ */

function LevelSelect({
  onPick,
  unlockAll,
  setUnlockAll,
  isPaid,
  unlocked,
  askUnlock,
}: {
  onPick: (i: number) => void;
  unlockAll: boolean;
  setUnlockAll: (v: boolean) => void;
  isPaid: (i: number) => boolean;
  unlocked: boolean;
  askUnlock: () => void;
}) {
  const p = useProgress();
  const total = FOCUS_CATALOG.reduce((s, l) => s + starsFor(p, "focus", l.id), 0);
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-6">
      <div className="grid gap-8 md:grid-cols-[1.2fr_1fr] md:items-end">
        <div>
          <Pill tone="yellow">JavaScript · Grades 4–5</Pill>
          <h2 className="mt-3 font-display text-4xl font-extrabold leading-none text-white md:text-5xl">Gadget Workshop</h2>
          <p className="mt-3 max-w-xl text-white/70">
            The launch crew needs gadgets to help them focus: timers, counters and trackers. Use{" "}
            <strong className="text-amber">variables</strong>, <strong className="text-amber">functions</strong> and{" "}
            <strong className="text-amber">button events</strong> in real JavaScript to build them, then tap your gadget to test it.
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/50">Stars collected</p>
          <p className="mt-1 font-display text-4xl text-amber">
            {total} <span className="text-white/40">/ {FOCUS_CATALOG.length * 3}</span>
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-white/60">
            <StarIcon /> every test passes <StarIcon /> the bonus test passes <StarIcon /> par lines or fewer
          </p>
        </div>
      </div>

      <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {FOCUS_CATALOG.map((l, i) => {
          const stars = starsFor(p, "focus", l.id);
          const paid = isPaid(i);
          const locked = paid || (!unlockAll && i > 0 && starsFor(p, "focus", FOCUS_CATALOG[i - 1].id) === 0);
          return (
            <li key={l.id}>
              <motion.button
                type="button"
                disabled={locked && !paid}
                onClick={() => (paid ? askUnlock() : onPick(i))}
                whileHover={locked ? undefined : { y: -4 }}
                whileTap={locked ? undefined : { scale: 0.97 }}
                className={`focus-ring group relative flex h-full w-full flex-col rounded-2xl border p-4 text-left transition ${
                  locked
                    ? "cursor-not-allowed border-white/5 bg-white/[0.03] opacity-50"
                    : stars
                    ? "border-amber/30 bg-gradient-to-br from-[#2a2d4a] to-[#1d2036] hover:border-amber/60"
                    : "border-sky-400/40 bg-gradient-to-br from-[#25305e] to-[#1d2036] shadow-[0_0_30px_-10px_rgba(96,165,250,0.6)] hover:border-sky-300"
                }`}
                aria-label={`Gadget ${i + 1}: ${l.title}, ${l.concept}${paid ? ", class level, needs class password" : locked ? ", locked" : `, ${stars} stars`}`}
              >
                <span className="flex items-center justify-between">
                  <span className="font-display text-3xl leading-none text-white/30">{String(i + 1).padStart(2, "0")}</span>
                  {paid ? <Art e="🔑" size={20} /> : locked ? <Art e="🔒" size={20} /> : <Stars count={stars} size="text-base" />}
                </span>
                <span className="mt-3 text-[11px] font-bold uppercase tracking-[0.15em] text-sky-300">{l.concept}</span>
                <span className="mt-0.5 text-lg font-bold text-white">{l.title}</span>
                {paid ? (
                  <span className="mt-2">
                    <LockBadge />
                  </span>
                ) : !locked && !stars ? (
                  <span className="mt-2 text-xs font-semibold text-amber">▶ Next up</span>
                ) : null}
              </motion.button>
            </li>
          );
        })}
      </ol>
      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-white/50">
        {unlocked ? (
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input type="checkbox" checked={unlockAll} onChange={(e) => setUnlockAll(e.target.checked)} className="accent-amber" />
            Instructor mode — unlock every gadget
          </label>
        ) : (
          <p>
            Gadgets 1–{FREE_LEVELS} are free.{" "}
            <button type="button" onClick={askUnlock} className="focus-ring rounded font-semibold text-amber underline-offset-4 hover:underline">
              Have a class password? Unlock all {FOCUS_CATALOG.length} →
            </button>
          </p>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Play screen                                                          */
/* ------------------------------------------------------------------ */

function TestRow({ name, state, note }: { name: string; state: "idle" | "pass" | "fail"; note: string }) {
  return (
    <li className="flex items-start gap-2 text-sm">
      <span className="mt-0.5 shrink-0" aria-hidden>
        {state === "pass" ? <Art e="✅" size={18} /> : state === "fail" ? <Art e="❌" size={18} /> : <span className="inline-block h-[18px] w-[18px] rounded-md border-2 border-white/20" />}
      </span>
      <span className="min-w-0">
        <span className={state === "pass" ? "text-white" : "text-white/80"}>{name}</span>
        <span className="sr-only">{state === "pass" ? " — passed" : state === "fail" ? " — failed" : " — not run yet"}</span>
        {state === "fail" && note ? <span className="block text-xs text-orange-300">{note}</span> : null}
      </span>
    </li>
  );
}

function Play({ index, level, onBack, onNext }: { index: number; level: FocusLevel; onBack: () => void; onNext: () => void }) {
  const storeKey = `codeship-focus-code-${level.id}`;
  const [code, setCode] = useState(level.starter);
  const [score, setScore] = useState<FocusScore | null>(null);
  const [running, setRunning] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [outcome, setOutcome] = useState<{ stars: number; xp: number; lines: number } | null>(null);
  const [confetti, setConfetti] = useState(0);
  const [log, setLog] = useState<string[]>([]);
  // Live gadget: the code from the last Run, the buttons pressed since, and the screen.
  const [liveCode, setLiveCode] = useState<string | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [screen, setScreen] = useState<string | null>(null);
  const [beepKey, setBeepKey] = useState(0);
  const [beepCount, setBeepCount] = useState(0);
  const [pressing, setPressing] = useState(false);
  const editor = useRef<CodeEditorHandle>(null);
  const fact = useDevFact(index);

  useEffect(() => {
    setCode(storageGet(storeKey) ?? level.starter);
    setScore(null);
    setOutcome(null);
    setShowHint(false);
    setLog([]);
    setLiveCode(null);
    setHistory([]);
    setScreen(null);
  }, [storeKey, level.starter]);

  useEffect(() => {
    storageSet(storeKey, code);
  }, [code, storeKey]);

  const lines = countLines(code);
  const labelFor = useCallback((id: string) => level.buttons.find((b) => b.id === id)?.label ?? id, [level.buttons]);

  const finish = useCallback(
    (s: FocusScore, ranCode: string) => {
      if (s.stars > 0) {
        const n = countLines(ranCode);
        const reward = completeLevel("focus", level.id, s.stars);
        setOutcome({ stars: s.stars, xp: reward.xp, lines: n });
        setConfetti((c) => c + 1);
        const badges: (string | false)[] = [level.buttons.length > 0 && "event-wirer"];
        const p = getProgress();
        if (FOCUS_CATALOG.every((l) => (p.stars[`focus:${l.id}`] ?? 0) > 0)) badges.push("focus-engineer");
        window.setTimeout(() => {
          badges.forEach((b) => {
            if (!b) return;
            const badge = earnBadge(b);
            if (badge) celebrate({ badge });
          });
        }, 900);
      }
    },
    [level],
  );

  const run = async () => {
    if (running) return;
    setRunning(true);
    setOutcome(null);
    setLog(["▶ Running your code and pressing the test buttons…"]);
    const first = earnBadge("hello-world");
    if (first) celebrate({ badge: first });
    const ranCode = code;
    const runs = await runScripts(level, ranCode, focusScripts(level));
    const s = scoreFocus(level, runs, countLines(ranCode));
    setScore(s);
    setRunning(false);
    const base = runs[0];
    setHistory([]);
    if (base.error) {
      setLiveCode(null);
      setScreen(base.screens.length ? base.screens[base.screens.length - 1] : null);
      setLog((l) => [...l, `⚠️ ${friendlyError(base.error!, COMMANDS)}`]);
    } else {
      setLiveCode(ranCode);
      setScreen(base.screens[0] ?? "");
      setBeepCount(base.beeps);
      if (base.beeps) setBeepKey((k) => k + 1);
      const passed = s.results.filter((r) => r.pass).length;
      const msgs = [`🧪 ${passed} of ${s.results.length} tests passed${s.bonus.pass ? " + bonus" : ""}.`];
      if (s.error) msgs.push(`⚠️ ${friendlyError(s.error, COMMANDS)}`);
      else if (s.stars === 0) msgs.push("Not quite yet. Look at the red tests: what does the screen show, and what should it show?");
      if (level.buttons.length) msgs.push("💡 Your gadget is live. Tap its buttons to try it!");
      setLog((l) => [...l, ...msgs]);
    }
    finish(s, ranCode);
  };

  const press = async (id: string) => {
    if (liveCode === null || pressing) return;
    setPressing(true);
    const next = [...history, id];
    const [r] = await runScripts(level, liveCode, [next]);
    setPressing(false);
    setHistory(next);
    setScreen(r.screens.length ? r.screens[r.screens.length - 1] : "");
    if (r.beeps > beepCount) setBeepKey((k) => k + 1);
    setBeepCount(r.beeps);
    if (r.error) {
      setLog((l) => [...l, `⚠️ ${friendlyError(r.error!, COMMANDS)}`]);
      setLiveCode(null);
    } else if (r.unwired.includes(id)) {
      setLog((l) => [...l, `🔌 Nothing is wired to ${labelFor(id)} yet. Use on("${id}", yourFunction).`]);
    }
  };

  const resetGadget = async () => {
    if (liveCode === null) return;
    const [r] = await runScripts(level, liveCode, [[]]);
    setHistory([]);
    setScreen(r.screens[0] ?? "");
    setBeepCount(r.beeps);
    setLog((l) => [...l, "↺ Gadget restarted."]);
  };

  const testState = (i: number): "idle" | "pass" | "fail" => (!score ? "idle" : score.results[i].pass ? "pass" : "fail");

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:px-6">
      <Confetti fire={confetti} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <button type="button" onClick={onBack} className="focus-ring rounded-lg px-3 py-1.5 text-sm font-semibold text-white/70 hover:bg-white/10 hover:text-white">
          ← All gadgets
        </button>
        <span className="text-sm text-white/40">
          Gadget {index + 1} of {FOCUS_CATALOG.length}
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section className="flex min-w-0 flex-col gap-4" aria-label="Mission and code">
          <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#262a48] to-[#1c1f35] p-5">
            <div className="flex flex-wrap items-center gap-2">
              <Pill tone="blue">{level.concept}</Pill>
              <Pill tone="yellow">Par: {level.par} lines</Pill>
              {level.bugHunt ? <Pill tone="pink">Fix the bugs</Pill> : null}
            </div>
            <h2 className="mt-3 font-display text-4xl leading-none text-white">{level.title}</h2>
            <p className="mt-2 flex items-start gap-2 font-semibold text-amber">
              <Art e="🎯" size={22} className="mt-0.5 shrink-0" /> <span>{level.mission}</span>
            </p>
            <details className="group mt-3 rounded-2xl bg-black/20 p-3 open:pb-4" open>
              <summary className="cursor-pointer list-none text-sm font-bold text-sky-200 marker:hidden">
                <span className="mr-1 inline-block transition group-open:rotate-90">▸</span> Learn it: {level.concept}
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-white/80">{level.lesson}</p>
              <pre
                className="keep-dark mt-3 overflow-x-auto rounded-xl bg-[#0f1120] p-3 font-mono text-[13px] leading-6"
                dangerouslySetInnerHTML={{ __html: highlight(level.example, COMMANDS) }}
              />
            </details>
          </div>

          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-2" role="toolbar" aria-label="Insert code">
              <span className="text-xs font-bold uppercase tracking-[0.15em] text-white/40">Tap to insert</span>
              {level.tools.map((t) => (
                <button
                  key={t.label}
                  type="button"
                  onClick={() => editor.current?.insert(t.insert)}
                  className="focus-ring rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-xs text-amber transition hover:border-amber/50 hover:bg-amber/10"
                >
                  {t.label}
                </button>
              ))}
            </div>
            <CodeEditor ref={editor} value={code} onChange={setCode} commands={COMMANDS} label={`Code for ${level.title}`} minLines={10} />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-white/50">
              <span>
                Lines of code: <strong className={lines <= level.par ? "text-emerald-300" : "text-orange-300"}>{lines}</strong> / par {level.par}
              </span>
              <button
                type="button"
                onClick={() => {
                  setCode(level.starter);
                  setLog((l) => [...l, "↺ Code reset to the starter."]);
                }}
                className="focus-ring rounded px-1 font-semibold text-white/60 underline-offset-4 hover:text-white hover:underline"
              >
                Start over
              </button>
            </div>
          </div>
        </section>

        <section className="flex min-w-0 flex-col gap-4" aria-label="Gadget and tests">
          <Gadget level={level} screen={screen} live={liveCode !== null} beepKey={beepKey} busy={pressing} onPress={press} />
          {liveCode !== null && level.buttons.length ? (
            <p className="-mt-2 text-center text-xs text-white/50">
              Buttons pressed: {history.length ? history.map(labelFor).join(" → ") : "none yet"}
              {history.length ? (
                <>
                  {" · "}
                  <button type="button" onClick={resetGadget} className="focus-ring rounded font-semibold text-amber underline-offset-4 hover:underline">
                    restart gadget
                  </button>
                </>
              ) : null}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-2">
            <motion.button
              type="button"
              onClick={run}
              disabled={running}
              whileTap={{ scale: 0.95 }}
              className="focus-ring flex-1 rounded-2xl bg-amber px-6 py-3.5 font-display text-2xl text-navy shadow-[0_10px_30px_-10px_rgba(255,215,64,0.8)] transition hover:brightness-105 disabled:opacity-60 sm:flex-none"
            >
              {running ? "Running…" : "▶ Run & test"}
            </motion.button>
            <button
              type="button"
              onClick={() => setShowHint((v) => !v)}
              className="focus-ring rounded-2xl border border-white/15 px-4 py-3 text-sm font-semibold text-white hover:bg-white/10"
              aria-expanded={showHint}
            >
              Hint
            </button>
          </div>

          {showHint ? (
            <motion.p initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-amber/30 bg-amber/10 p-3 text-sm text-amber">
              <Art e="💡" size={22} className="mr-1" /> {level.hint}
            </motion.p>
          ) : null}

          <div className="rounded-2xl border border-white/10 bg-white/5 p-4" aria-live="polite">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">Gadget tests</p>
            <ul className="space-y-1.5">
              {level.tests.map((t, i) => (
                <TestRow key={t.name} name={t.name} state={testState(i)} note={score?.results[i].note ?? ""} />
              ))}
              <TestRow name={level.bonus.name} state={!score ? "idle" : score.bonus.pass ? "pass" : "fail"} note={score?.bonus.note ?? ""} />
            </ul>
          </div>

          <div className="min-h-[96px] rounded-2xl border border-white/10 bg-black/30 p-3 font-mono text-xs leading-relaxed text-white/80" aria-live="polite" aria-label="Console">
            <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.2em] text-white/30">Console</p>
            {log.length ? (
              log.slice(-6).map((l, i) => (
                <p key={i} className={l.startsWith("⚠️") ? "text-orange-300" : ""}>
                  <ArtText text={l} />
                </p>
              ))
            ) : (
              <p className="text-white/40">Write your code, then press Run. Errors show up here — they’re clues, not failures!</p>
            )}
          </div>
          <p className="text-xs text-white/40">Did you know? {fact}</p>
        </section>
      </div>

      <Modal open={!!outcome} onClose={() => setOutcome(null)} label="Gadget complete">
        {outcome ? (
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-emerald-300">Gadget built</p>
            <h3 className="mt-1 font-display text-5xl">{outcome.stars === 3 ? "Perfect code!" : outcome.stars === 2 ? "Great job!" : "It works!"}</h3>
            <div className="mt-4">
              <Stars count={outcome.stars} size="text-5xl" animate />
            </div>
            <ul className="mx-auto mt-4 max-w-xs space-y-1 text-left text-sm text-white/80">
              <li className="flex items-center gap-2">
                <Art e="✅" size={20} /> Every test passes
              </li>
              <li className="flex items-center gap-2">
                {outcome.stars >= 2 ? <Art e="✅" size={20} /> : <span className="inline-block h-5 w-5 rounded-md border-2 border-white/20" />} Bonus test passes
              </li>
              <li className="flex items-center gap-2">
                {outcome.stars === 3 ? <Art e="✅" size={20} /> : <span className="inline-block h-5 w-5 rounded-md border-2 border-white/20" />} {outcome.lines} lines (par {level.par})
              </li>
            </ul>
            {outcome.stars < 3 ? (
              <p className="mt-3 text-sm text-amber/90">
                {outcome.stars === 1 ? `Can you pass the bonus test too? “${level.bonus.name.replace(/^Bonus: /, "")}”` : `Pro tip: can you do it in ${level.par} lines?`}
              </p>
            ) : null}
            {outcome.xp ? <p className="mt-3 font-display text-3xl text-amber">+{outcome.xp} XP</p> : null}
            <div className="mt-6 flex flex-col gap-2 sm:flex-row">
              <button type="button" onClick={() => setOutcome(null)} className="focus-ring flex-1 rounded-2xl border border-white/15 px-4 py-3 font-semibold hover:bg-white/10">
                {level.buttons.length ? "Play with my gadget" : "Improve my code"}
              </button>
              {index < FOCUS_CATALOG.length - 1 ? (
                <button type="button" onClick={onNext} className="focus-ring flex-1 rounded-2xl bg-amber px-4 py-3 font-bold text-navy">
                  Next gadget →
                </button>
              ) : (
                <button type="button" onClick={onBack} className="focus-ring flex-1 rounded-2xl bg-amber px-4 py-3 font-bold text-navy">
                  <Art e="🏆" size={20} /> All gadgets
                </button>
              )}
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

export function FocusLab() {
  const [index, setIndex] = useState<number | null>(null);
  const [unlockAll, setUnlockAll] = useState(false);
  const [asking, setAsking] = useState(false);
  const access = useLevelAccess("developers");
  // Gadgets 6+ come from the server only after the class password (see usePaidLevels).
  const paid = usePaidLevels<FocusLevel>("focus", access.unlocked);
  const levels: FocusLevel[] = paid.levels ? [...FOCUS_FREE_LEVELS, ...paid.levels] : FOCUS_FREE_LEVELS;
  const current = index === null ? undefined : levels[index];

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [index]);

  return (
    <>
      <ArcadeTopBar title="Focus Lab" emoji="⏰" semester="Ship It! Arcade · JavaScript" />
      <RewardLayer />
      {index === null || access.isLocked(index) ? (
        <LevelSelect
          onPick={setIndex}
          unlockAll={unlockAll}
          setUnlockAll={setUnlockAll}
          isPaid={access.isLocked}
          unlocked={access.unlocked}
          askUnlock={() => setAsking(true)}
        />
      ) : !current ? (
        <div className="mx-auto max-w-md px-4 py-24 text-center text-white/70" aria-live="polite">
          {paid.failed ? (
            <>
              <p>We couldn’t load this gadget. Check your internet connection and try again.</p>
              <button type="button" onClick={() => setIndex(null)} className="focus-ring mt-4 rounded-xl border border-white/20 px-4 py-2 font-semibold text-white">
                ← All gadgets
              </button>
            </>
          ) : (
            <p>Loading gadget…</p>
          )}
        </div>
      ) : (
        <Play
          key={index}
          index={index}
          level={current}
          onBack={() => setIndex(null)}
          onNext={() => {
            const next = Math.min(FOCUS_CATALOG.length - 1, index + 1);
            if (access.isLocked(next)) {
              setIndex(null);
              setAsking(true);
            } else setIndex(next);
          }}
        />
      )}
      <UnlockModal open={asking} onClose={() => setAsking(false)} program="developers" onUnlock={access.markUnlocked} />
    </>
  );
}
