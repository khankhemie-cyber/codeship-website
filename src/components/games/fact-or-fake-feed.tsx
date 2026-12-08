"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  FEED_CATALOG,
  FEED_FREE_LEVELS,
  checkRun,
  countLines,
  runFeed,
  scoreFeed,
  type FeedEvent,
  type FeedLevel,
  type FeedPost,
  type FeedRun,
} from "@/lib/games/feed";
import { friendlyError, guardLoops, runInWorker } from "@/lib/games/sandbox";
import { completeLevel, earnBadge, getProgress, starsFor, useProgress } from "@/lib/games/progress";
import { ArcadeTopBar, Confetti, Modal, Pill, RewardLayer, Stars, celebrate, useDevFact } from "./arcade-kit";
import { CodeEditor, highlight, type CodeEditorHandle } from "./code-editor";
import { FREE_LEVELS, LockBadge, UnlockModal, useLevelAccess, usePaidLevels } from "./level-lock";
import { Art, ArtText, StarIcon } from "./art";

const COMMANDS = ["flag", "report", "posts", "console", "log", "includes", "toUpperCase", "toLowerCase", "length", "thisYear", "words"];

type Verdict = "trust" | "check";
type Phase = "code" | "judge" | "judged";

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

function formatShares(n: number) {
  return n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : String(n);
}

/* ------------------------------------------------------------------ */
/* Feed cards                                                           */
/* ------------------------------------------------------------------ */

function PostCard({
  post,
  index,
  looking,
  flag,
  phase,
  choice,
  onChoose,
}: {
  post: FeedPost;
  index: number;
  looking: boolean;
  flag: string | null;
  phase: Phase;
  choice: Verdict | undefined;
  onChoose: (v: Verdict) => void;
}) {
  const judged = phase === "judged";
  const right = judged && choice === post.verdict;
  return (
    <li
      className={`relative rounded-2xl border p-3 transition-colors duration-200 ${
        looking ? "border-sky-300 bg-[#1f2336] ring-2 ring-sky-300/70 shadow-[0_0_24px_-6px_rgba(96,165,250,0.8)]" : flag ? "border-rose-400 bg-[#1f2336] ring-2 ring-rose-400/40" : "border-white/10 bg-[#1f2336]"
      }`}
    >
      {looking ? (
        <span className="absolute -left-2 top-3 rounded-md bg-sky-300 px-1.5 py-0.5 font-mono text-[11px] font-bold text-navy shadow" aria-hidden>
          i = {index}
        </span>
      ) : null}
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 font-mono text-xs font-bold text-white/70" aria-hidden>
          {index}
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 text-[11px] text-white/50">
            <span className="font-semibold text-white/70">{post.author}</span>
            <span>· {post.year}</span>
            <span className="inline-flex items-center gap-0.5">· <Art e="🔁" size={12} /> {formatShares(post.shares)}</span>
          </p>
          <p className="mt-0.5 break-words font-bold leading-snug text-white">{post.headline}</p>
          <p className={`mt-1 text-xs ${post.source ? "text-white/55" : "font-semibold text-orange-300"}`}>
            Source: {post.source || "none listed"}
          </p>
          {flag ? (
            <motion.p
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="mt-2 inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-2 py-0.5 text-[11px] font-bold text-rose-200"
            >
              ⚑ {flag}
            </motion.p>
          ) : null}
          {phase !== "code" ? (
            <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label={`Your judgement for post ${index}`}>
              {(
                [
                  ["trust", "👍", "Trust"],
                  ["check", "🔍", "Check before sharing"],
                ] as const
              ).map(([v, e, label]) => (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={choice === v}
                  disabled={judged}
                  onClick={() => onChoose(v)}
                  className={`focus-ring inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-bold transition ${
                    choice === v ? "border-amber bg-amber text-navy" : "border-white/15 text-white/80 hover:bg-white/10"
                  } disabled:cursor-default`}
                >
                  <Art e={e} size={16} /> {label}
                </button>
              ))}
            </div>
          ) : null}
          {judged ? (
            <p className={`mt-2 rounded-xl p-2 text-xs leading-relaxed ${right ? "bg-emerald-400/10 text-emerald-200" : "bg-orange-400/10 text-orange-200"}`}>
              <strong>{right ? "✓ Agreed." : `✗ Fact-checkers say: ${post.verdict === "trust" ? "trust" : "check before sharing"}.`}</strong> {post.why}
            </p>
          ) : null}
        </div>
      </div>
    </li>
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
  const total = FEED_CATALOG.reduce((s, l) => s + starsFor(p, "feed", l.id), 0);
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-6">
      <div className="grid gap-8 md:grid-cols-[1.2fr_1fr] md:items-end">
        <div>
          <Pill tone="yellow">JavaScript · Grades 4–5</Pill>
          <h2 className="mt-3 font-display text-4xl font-extrabold leading-none text-white md:text-5xl">The Fact-Check Desk</h2>
          <p className="mt-3 max-w-xl text-white/70">
            The space station’s news feed is full of posts. Some are true, some are tricks. Write <strong className="text-amber">JavaScript loops</strong> that
            scan every post for warning signs, then be the judge yourself. Code can find clues, but people decide.
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/50">Stars collected</p>
          <p className="mt-1 font-display text-4xl text-amber">
            {total} <span className="text-white/40">/ {FEED_CATALOG.length * 3}</span>
          </p>
          <ul className="mt-1 space-y-0.5 text-xs text-white/60">
            <li className="flex items-center gap-1"><StarIcon /> your scanner finds the right posts, today and tomorrow</li>
            <li className="flex items-center gap-1"><StarIcon /> your judgements match the fact-checkers</li>
            <li className="flex items-center gap-1"><StarIcon /> par lines of code or fewer</li>
          </ul>
        </div>
      </div>

      <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {FEED_CATALOG.map((l, i) => {
          const stars = starsFor(p, "feed", l.id);
          const paid = isPaid(i);
          const locked = paid || (!unlockAll && i > 0 && starsFor(p, "feed", FEED_CATALOG[i - 1].id) === 0);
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
                aria-label={`Level ${i + 1}: ${l.title}, ${l.concept}${paid ? ", class level, needs class password" : locked ? ", locked" : `, ${stars} stars`}`}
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
            Instructor mode — unlock every level
          </label>
        ) : (
          <p>
            Levels 1–{FREE_LEVELS} are free.{" "}
            <button type="button" onClick={askUnlock} className="focus-ring rounded font-semibold text-amber underline-offset-4 hover:underline">
              Have a class password? Unlock all {FEED_CATALOG.length} →
            </button>
          </p>
        )}
      </div>
      <p className="mt-6 max-w-2xl text-xs text-white/40">Every post, outlet and username in this game is made up for practice.</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Play screen                                                          */
/* ------------------------------------------------------------------ */

const EMPTY_RUN = (message: string): FeedRun => ({ events: [], flags: [], reports: [], error: { stop: "timeout", message } });

function Play({ index, level, onBack, onNext }: { index: number; level: FeedLevel; onBack: () => void; onNext: () => void }) {
  const storeKey = `codeship-feed-code-${level.id}`;
  const reduce = useReducedMotion();
  const [code, setCode] = useState(level.starter);
  const [running, setRunning] = useState(false);
  const [look, setLook] = useState<number | null>(null);
  const [flags, setFlags] = useState<Record<number, string>>({});
  const [log, setLog] = useState<string[]>([]);
  const [phase, setPhase] = useState<Phase>("code");
  const [tomorrowOk, setTomorrowOk] = useState<boolean | null>(null);
  const [choices, setChoices] = useState<Record<number, Verdict>>({});
  const [showHint, setShowHint] = useState(false);
  const [outcome, setOutcome] = useState<{ stars: number; xp: number; lines: number; judgedRight: boolean } | null>(null);
  const [confetti, setConfetti] = useState(0);
  const editor = useRef<CodeEditorHandle>(null);
  const timer = useRef<number | null>(null);
  const judgeRef = useRef<HTMLDivElement>(null);
  const fact = useDevFact(index + 3);
  const lines = countLines(code);

  useEffect(() => {
    setCode(storageGet(storeKey) ?? level.starter);
  }, [storeKey, level.starter]);

  useEffect(() => {
    storageSet(storeKey, code);
  }, [code, storeKey]);

  useEffect(
    () => () => {
      if (timer.current) window.clearInterval(timer.current);
    },
    [],
  );

  const stop = () => {
    if (timer.current) window.clearInterval(timer.current);
    timer.current = null;
  };

  const reset = () => {
    stop();
    setRunning(false);
    setLook(null);
    setFlags({});
    setLog([]);
    setPhase("code");
    setTomorrowOk(null);
    setChoices({});
  };

  const finish = useCallback(
    (runs: FeedRun[]) => {
      setRunning(false);
      setLook(null);
      const today = runs[0];
      if (today.error) {
        setLog((l) => [...l, `⚠️ ${friendlyError(today.error!, COMMANDS)}`]);
        return;
      }
      const t = checkRun(today, level.flags, level.report, level.posts.length);
      const next: string[] = [];
      if (level.report !== undefined && today.reports.length) next.push(`📊 You reported ${today.reports[today.reports.length - 1]}`);
      if (!t.ok) {
        t.problems.forEach((p) => next.push(`⚠️ ${p}`));
        setLog((l) => [...l, ...next]);
        return;
      }
      next.push("✅ Today’s feed: your scanner found every clue.");
      if (level.tomorrow) {
        const tr = runs[1];
        const tm = tr && tr.error ? { ok: false, problems: [friendlyError(tr.error, COMMANDS)] } : checkRun(tr, level.tomorrow.flags, level.tomorrow.report, level.tomorrow.posts.length);
        setTomorrowOk(tm.ok);
        if (!tm.ok) {
          next.push("❌ Tomorrow’s feed (hidden): your scanner got it wrong there.");
          next.push("⚠️ Did you type post numbers? A loop that checks every post works on any feed.");
          setLog((l) => [...l, ...next]);
          return;
        }
        next.push("✅ Tomorrow’s feed (hidden): it works there too!");
      }
      next.push("🧐 Now you be the judge: code can find clues, but people decide.");
      setLog((l) => [...l, ...next]);
      setPhase("judge");
      window.setTimeout(() => judgeRef.current?.focus(), 50);
    },
    [level],
  );

  const run = async () => {
    if (running) return;
    reset();
    setRunning(true);
    setLog(["▶ Scanning the feed…"]);
    const first = earnBadge("hello-world");
    if (first) celebrate({ badge: first });
    const feeds = level.tomorrow ? [level.posts, level.tomorrow.posts] : [level.posts];
    const res = await runInWorker(
      runFeed,
      { code: guardLoops(code), feeds, extra: level.extra ?? {} },
      () => ({ runs: [EMPTY_RUN("")] }),
    );
    const runs = res.runs;
    // Show the loop moving down the feed: one event at a time.
    const events: FeedEvent[] = runs[0].events;
    const apply = (e: FeedEvent) => {
      if (e.kind === "look") setLook(e.i);
      else if (e.kind === "flag") {
        setLook(e.i);
        setFlags((f) => ({ ...f, [e.i]: e.reason }));
        setLog((l) => [...l, `🔍 Post ${e.i} flagged: ${e.reason}`]);
      } else if (e.kind === "report") setLog((l) => [...l, `📊 report(${e.n})`]);
      else setLog((l) => [...l, `💬 ${e.msg}`]);
    };
    if (reduce || !events.length) {
      events.forEach(apply);
      finish(runs);
      return;
    }
    const ms = events.length > 40 ? 70 : 260;
    let i = 0;
    timer.current = window.setInterval(() => {
      if (i >= events.length) {
        stop();
        finish(runs);
        return;
      }
      apply(events[i]);
      i++;
    }, ms);
  };

  const allChosen = level.posts.every((_, i) => choices[i]);

  const submitJudgement = () => {
    if (!allChosen) return;
    setPhase("judged");
    const judgedRight = level.posts.every((p, i) => choices[i] === p.verdict);
    const stars = scoreFeed(true, judgedRight, lines, level.par);
    const reward = completeLevel("feed", level.id, stars);
    setOutcome({ stars, xp: reward.xp, lines, judgedRight });
    setConfetti((n) => n + 1);
    const wrong = level.posts.filter((p, i) => choices[i] !== p.verdict).length;
    setLog((l) => [...l, judgedRight ? "🧐 Every judgement matches the fact-checkers!" : `🔍 ${wrong} judgement${wrong === 1 ? "" : "s"} differ from the fact-checkers. Read why under each post.`]);
    const badges: (string | false)[] = [judgedRight && "sharp-eye"];
    const p = getProgress();
    if (FEED_CATALOG.every((c) => (p.stars[`feed:${c.id}`] ?? 0) > 0)) badges.push("feed-checker");
    window.setTimeout(() => {
      badges.forEach((b) => {
        if (!b) return;
        const badge = earnBadge(b);
        if (badge) celebrate({ badge });
      });
    }, 900);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:px-6">
      <Confetti fire={confetti} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <button type="button" onClick={onBack} className="focus-ring rounded-lg px-3 py-1.5 text-sm font-semibold text-white/70 hover:bg-white/10 hover:text-white">
          ← All levels
        </button>
        <span className="text-sm text-white/40">
          Level {index + 1} of {FEED_CATALOG.length}
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {/* Left: brief + editor */}
        <section className="flex min-w-0 flex-col gap-4" aria-label="Mission and code">
          <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#262a48] to-[#1c1f35] p-5">
            <div className="flex flex-wrap items-center gap-2">
              <Pill tone="blue">{level.concept}</Pill>
              <Pill tone="yellow">Par: {level.par} {level.par === 1 ? "line" : "lines"}</Pill>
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
            {level.extra ? (
              <p className="mt-3 break-words font-mono text-xs text-white/60">
                Given to you:{" "}
                {Object.entries(level.extra).map(([k, v]) => (
                  <span key={k} className="mr-3 text-sky-200">
                    {k} = {JSON.stringify(v)}
                  </span>
                ))}
              </p>
            ) : null}
          </div>

          <div>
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
            <CodeEditor ref={editor} value={code} onChange={setCode} commands={COMMANDS} label={`Code for ${level.title}`} minLines={9} />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-white/50">
              <span>
                Lines of code: <strong className={lines <= level.par ? "text-emerald-300" : "text-orange-300"}>{lines}</strong> / par {level.par}
              </span>
              <span className="hidden md:inline">Tab indents · Esc then Tab to leave the editor</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <motion.button
              type="button"
              onClick={run}
              disabled={running}
              whileTap={{ scale: 0.95 }}
              className="focus-ring flex-1 rounded-2xl bg-amber px-6 py-3.5 font-display text-2xl text-navy shadow-[0_10px_30px_-10px_rgba(255,215,64,0.8)] transition hover:brightness-105 disabled:opacity-60 sm:flex-none"
            >
              {running ? "Scanning…" : "▶ Run scanner"}
            </motion.button>
            <button type="button" onClick={reset} className="focus-ring rounded-2xl border border-white/15 px-4 py-3 text-sm font-semibold text-white hover:bg-white/10">
              ↺ Clear flags
            </button>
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

          <div className="min-h-[96px] rounded-2xl border border-white/10 bg-black/30 p-3 font-mono text-xs leading-relaxed text-white/80" aria-live="polite" aria-label="Scanner console">
            <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.2em] text-white/30">Console</p>
            {log.length ? (
              log.slice(-8).map((l, i) => (
                <p key={i} className={l.startsWith("⚠️") || l.startsWith("❌") ? "text-orange-300" : l.startsWith("✅") ? "text-emerald-300" : ""}>
                  <ArtText text={l} />
                </p>
              ))
            ) : (
              <p className="text-white/40">Write your scanner, then press Run. Errors show up here — they’re clues, not failures!</p>
            )}
          </div>
        </section>

        {/* Right: the feed */}
        <section className="flex min-w-0 flex-col gap-3" aria-label="News feed">
          <div className="rounded-[2rem] border-4 border-white/15 bg-[#14162a] p-3 shadow-[0_20px_50px_-25px_rgba(0,0,0,0.6)]">
            {/* keep-dark: the phone frame stays dark in the light arcade theme, so its header stays white. */}
            <div className="keep-dark mb-3 flex items-center justify-between px-1">
              <p className="font-display text-lg text-white">
                <Art e="📰" size={20} /> Station Feed
              </p>
              <p className="font-mono text-[11px] text-white/50">posts.length = {level.posts.length}</p>
            </div>
            <ul className="flex flex-col gap-2 pl-2">
              {level.posts.map((post, i) => (
                <PostCard
                  key={i}
                  post={post}
                  index={i}
                  looking={look === i}
                  flag={flags[i] ?? null}
                  phase={phase}
                  choice={choices[i]}
                  onChoose={(v) => setChoices((c) => ({ ...c, [i]: v }))}
                />
              ))}
            </ul>
          </div>

          {level.tomorrow ? (
            <p className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white/70">
              <Art e="🔒" size={16} /> Tomorrow’s feed ({level.tomorrow.posts.length} hidden posts):{" "}
              <strong className={tomorrowOk === null ? "text-white/50" : tomorrowOk ? "text-emerald-300" : "text-orange-300"}>
                {tomorrowOk === null ? "not tested yet" : tomorrowOk ? "✅ scanner works" : "❌ not yet"}
              </strong>
            </p>
          ) : null}

          {phase !== "code" ? (
            <div ref={judgeRef} tabIndex={-1} className="rounded-2xl border border-amber/30 bg-amber/10 p-4 outline-none">
              <p className="font-display text-xl text-amber">
                <Art e="🧐" size={22} /> You be the judge
              </p>
              <p className="mt-1 text-sm text-white/80">
                For each post, pick <strong>👍 Trust</strong> or <strong>🔍 Check before sharing</strong>. Think: who wrote it? Is there a source? Is it shouting,
                old, or too good to be true?
              </p>
              {phase === "judge" ? (
                <button
                  type="button"
                  onClick={submitJudgement}
                  disabled={!allChosen}
                  className="focus-ring mt-3 w-full rounded-xl bg-amber px-4 py-2.5 font-bold text-navy disabled:opacity-50"
                >
                  {allChosen ? "Submit my judgements" : `Judge every post (${Object.keys(choices).length}/${level.posts.length})`}
                </button>
              ) : (
                <p className="mt-2 text-sm font-semibold text-white/80">Judged! Read why under each post. Run your scanner again to judge once more.</p>
              )}
            </div>
          ) : null}
          <p className="text-xs text-white/40">Did you know? {fact}</p>
        </section>
      </div>

      <Modal open={!!outcome} onClose={() => setOutcome(null)} label="Level complete">
        {outcome ? (
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-emerald-300">Feed checked</p>
            <h3 className="mt-1 font-display text-5xl">{outcome.stars === 3 ? "Super sleuth!" : outcome.stars === 2 ? "Great checking!" : "Scanner works!"}</h3>
            <div className="mt-4">
              <Stars count={outcome.stars} size="text-5xl" animate />
            </div>
            <ul className="mx-auto mt-4 max-w-xs space-y-1 text-left text-sm text-white/80">
              <li className="flex items-center gap-2">
                <Art e="✅" size={20} /> Scanner found the right posts{level.tomorrow ? ", today and tomorrow" : ""}
              </li>
              <li className="flex items-center gap-2">
                {outcome.judgedRight ? <Art e="✅" size={20} /> : <span className="inline-block h-5 w-5 rounded-md border-2 border-white/20" />} Every judgement matched
              </li>
              <li className="flex items-center gap-2">
                {outcome.stars === 3 ? <Art e="✅" size={20} /> : <span className="inline-block h-5 w-5 rounded-md border-2 border-white/20" />} {outcome.lines}{" "}
                lines (par {level.par})
              </li>
            </ul>
            {outcome.stars < 3 ? (
              <p className="mt-3 text-sm text-amber/90">
                {!outcome.judgedRight ? "Read why under each post, then run your scanner again to judge once more." : `Pro tip: can you do it in ${level.par} lines?`}
              </p>
            ) : null}
            {outcome.xp ? <p className="mt-3 font-display text-3xl text-amber">+{outcome.xp} XP</p> : null}
            <div className="mt-6 flex flex-col gap-2 sm:flex-row">
              <button type="button" onClick={() => setOutcome(null)} className="focus-ring flex-1 rounded-2xl border border-white/15 px-4 py-3 font-semibold hover:bg-white/10">
                See why
              </button>
              {index < FEED_CATALOG.length - 1 ? (
                <button type="button" onClick={onNext} className="focus-ring flex-1 rounded-2xl bg-amber px-4 py-3 font-bold text-navy">
                  Next level →
                </button>
              ) : (
                <button type="button" onClick={onBack} className="focus-ring flex-1 rounded-2xl bg-amber px-4 py-3 font-bold text-navy">
                  <Art e="🏆" size={20} /> All levels
                </button>
              )}
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

export function FactOrFakeFeed() {
  const [index, setIndex] = useState<number | null>(null);
  const [unlockAll, setUnlockAll] = useState(false);
  const [asking, setAsking] = useState(false);
  const access = useLevelAccess("developers");
  // Levels 6+ come from the server only after the class password (see usePaidLevels).
  const paid = usePaidLevels<FeedLevel>("feed", access.unlocked);
  const levels: FeedLevel[] = paid.levels ? [...FEED_FREE_LEVELS, ...paid.levels] : FEED_FREE_LEVELS;
  const current = index === null ? undefined : levels[index];

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [index]);

  return (
    <>
      <ArcadeTopBar title="Fact or Fake Feed" emoji="📰" semester="Ship It! Arcade · JavaScript" />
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
              <p>We couldn’t load this level. Check your internet connection and try again.</p>
              <button type="button" onClick={() => setIndex(null)} className="focus-ring mt-4 rounded-xl border border-white/20 px-4 py-2 font-semibold text-white">
                ← All levels
              </button>
            </>
          ) : (
            <p>Loading level…</p>
          )}
        </div>
      ) : (
        <Play
          key={index}
          index={index}
          level={current}
          onBack={() => setIndex(null)}
          onNext={() => {
            const next = Math.min(FEED_CATALOG.length - 1, index + 1);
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
