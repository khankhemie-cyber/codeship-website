"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BUDGET_CATALOG,
  BUDGET_FREE_LEVELS,
  payloadFor,
  scoreBudget,
  simulateBudget,
  type BudgetLevel,
  type BudgetResult,
  type BudgetScore,
  type BudgetWeek,
} from "@/lib/games/budget";
import { countLines, friendlyError, guardLoops, runInWorker } from "@/lib/games/sandbox";
import { completeLevel, earnBadge, getProgress, starsFor, useProgress } from "@/lib/games/progress";
import { ArcadeTopBar, Confetti, Modal, Pill, RewardLayer, Stars, celebrate, useDevFact } from "./arcade-kit";
import { CodeEditor, highlight, type CodeEditorHandle } from "./code-editor";
import { FREE_LEVELS, LockBadge, UnlockModal, useLevelAccess, usePaidLevels } from "./level-lock";
import { Art, ArtText, StarIcon, artName } from "./art";

const COMMANDS = ["payday", "earn", "save", "spend", "wallet", "savings", "week", "report", "log", "prices"];
const WEEK_MS = 420;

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

/** Run a plan in a throwaway worker (loop-guarded, hard timeout). */
function runPlan(code: string, level: BudgetLevel): Promise<BudgetResult> {
  return runInWorker(simulateBudget, payloadFor(level, guardLoops(code)), () => ({
    weeks: [],
    wallet: 0,
    savings: 0,
    weeksUsed: 0,
    reported: null,
    logs: [],
    error: { stop: "timeout", message: "" },
  }));
}

/** Fluent artwork when we have it, otherwise the plain emoji. */
function Pic({ e, size = 28, alt = "" }: { e: string; size?: number; alt?: string }) {
  if (artName(e)) return <Art e={e} size={size} alt={alt} />;
  return (
    <span role={alt ? "img" : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true} style={{ fontSize: size * 0.85, lineHeight: 1 }}>
      {e}
    </span>
  );
}

const coins = (n: number) => `${n} coin${n === 1 ? "" : "s"}`;

/* ------------------------------------------------------------------ */
/* Savings jar + week chart                                             */
/* ------------------------------------------------------------------ */

function Jar({ level, savings, wallet, bought }: { level: BudgetLevel; savings: number; wallet: number; bought: boolean }) {
  const target = level.goal.savings ?? Math.max(...(level.prices ?? [1]));
  const amount = level.goal.savings !== undefined ? savings : wallet;
  const pct = Math.min(100, Math.round((amount / Math.max(1, target)) * 100));
  const reached = level.goal.savings !== undefined ? savings >= target : bought;
  return (
    <div className="flex items-center gap-4 rounded-3xl border border-white/10 bg-gradient-to-br from-[#262a48] to-[#1c1f35] p-4">
      <div className="relative h-28 w-20 shrink-0" aria-hidden>
        <div className="absolute left-1/2 top-0 h-3 w-14 -translate-x-1/2 rounded-md bg-amber/80" />
        <div className="absolute inset-x-0 bottom-0 top-2 overflow-hidden rounded-b-[28px] rounded-t-xl border-4 border-white/70 bg-white/5">
          <div
            className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-amber to-[#ffe98a] transition-[height] duration-500 ease-out motion-reduce:transition-none"
            style={{ height: `${pct}%` }}
          />
          <div className="absolute inset-0 flex items-center justify-center">
            <Pic e={level.goal.emoji} size={34} />
          </div>
        </div>
      </div>
      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/50">{level.goal.savings !== undefined ? "Savings jar" : "Wallet"}</p>
        <p className="font-display text-4xl leading-none text-amber tabular-nums">
          {amount}
          <span className="text-xl text-white/40"> / {target}</span>
        </p>
        <p className="mt-1 text-sm text-white/75">
          {reached ? (
            <span className="font-bold text-emerald-300">
              {level.goal.buy ? `Bought the ${level.goal.item}!` : `Enough for the ${level.goal.item}!`}
            </span>
          ) : level.goal.buy ? (
            <>Goal: buy the {level.goal.item} at the best price</>
          ) : (
            <>Goal: {coins(target)} for the {level.goal.item}</>
          )}
        </p>
        <p className="mt-0.5 text-xs text-white/50 tabular-nums">
          Wallet {coins(wallet)} · Jar {coins(savings)}
        </p>
      </div>
    </div>
  );
}

function WeekChart({ level, rows }: { level: BudgetLevel; rows: BudgetWeek[] }) {
  const goal = level.goal.savings ?? 0;
  const max = Math.max(goal, 1, ...rows.map((r) => r.walletEnd + r.savingsEnd));
  const cols = Array.from({ length: level.weeks }, (_, i) => rows[i]);
  const last = rows[rows.length - 1];
  const summary = last
    ? `Week ${last.week}: ${coins(last.savingsEnd)} saved, ${coins(last.walletEnd)} in the wallet.`
    : `No weeks yet. Your plan has ${level.weeks} weeks.`;
  return (
    <div className="rounded-3xl border border-white/10 bg-black/20 p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-white/60">
        <span className="uppercase tracking-[0.2em] text-white/40">Week by week</span>
        <span className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-amber" /> jar</span>
          <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-sky-400" /> wallet</span>
        </span>
      </div>
      <div className="relative h-36" role="img" aria-label={summary}>
        {goal ? (
          <div className="absolute inset-x-0 border-t-2 border-dashed border-emerald-300/60" style={{ bottom: `${(goal / max) * 100}%` }}>
            <span className="absolute -top-4 right-0 text-[10px] font-bold text-emerald-300">goal {goal}</span>
          </div>
        ) : null}
        <div className="absolute inset-0 flex items-end gap-1">
          {cols.map((r, i) => (
            <div key={i} className="flex h-full min-w-0 flex-1 flex-col justify-end">
              {r ? (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex w-full flex-col justify-end overflow-hidden rounded-t-md">
                  <div className="w-full bg-sky-400 transition-[height] duration-300 motion-reduce:transition-none" style={{ height: `${(r.walletEnd / max) * 144}px` }} />
                  <div className="w-full bg-amber transition-[height] duration-300 motion-reduce:transition-none" style={{ height: `${(r.savingsEnd / max) * 144}px` }} />
                </motion.div>
              ) : (
                <div className="h-1 w-full rounded bg-white/10" />
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-1 flex gap-1" aria-hidden>
        {cols.map((r, i) => (
          <span key={i} className={`min-w-0 flex-1 text-center text-[10px] font-bold ${r ? "text-white/70" : "text-white/30"}`}>
            {i + 1}
          </span>
        ))}
      </div>
    </div>
  );
}

function Ledger({ rows }: { rows: BudgetWeek[] }) {
  const end = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = end.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [rows.length]);
  if (!rows.length) return null;
  return (
    <ol ref={end} className="max-h-48 space-y-1 overflow-y-auto rounded-2xl border border-white/10 bg-black/20 p-3 text-xs leading-relaxed text-white/80" aria-label="Money ledger">
      {rows.map((r) => (
        <li key={r.week}>
          <strong className="text-white">Week {r.week}:</strong>{" "}
          {r.events.map((e, i) => (
            <span key={i}>
              {i ? " · " : ""}
              {e.kind === "allowance" ? (
                <span className="text-emerald-300">+{e.amount} allowance</span>
              ) : e.kind === "earn" ? (
                <span className="text-emerald-300">+{e.amount} {e.label}</span>
              ) : e.kind === "save" ? (
                <span className="text-amber">→{e.amount} saved</span>
              ) : (
                <span className="text-pink-300">−{e.amount} {e.label}</span>
              )}
            </span>
          ))}
          <span className="text-white/45">
            {" "}
            — wallet {r.walletEnd} · jar {r.savingsEnd}
          </span>
        </li>
      ))}
    </ol>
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
  const total = BUDGET_CATALOG.reduce((s, l) => s + starsFor(p, "budget", l.id), 0);
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-6">
      <div className="grid gap-8 md:grid-cols-[1.2fr_1fr] md:items-end">
        <div>
          <Pill tone="yellow">JavaScript · Grades 4–5</Pill>
          <h2 className="mt-3 font-display text-4xl font-extrabold leading-none text-white md:text-5xl">Budget Quest</h2>
          <p className="mt-3 max-w-xl text-white/70">
            Launch day is coming and you need gear! Write a <strong className="text-amber">JavaScript plan</strong> that runs week by week:
            collect your allowance, pay for needs, enjoy a treat, and fill your savings jar.
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/50">Stars collected</p>
          <p className="mt-1 font-display text-4xl text-amber">
            {total} <span className="text-white/40">/ {BUDGET_CATALOG.length * 3}</span>
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-white/60">
            <StarIcon /> reach the goal <StarIcon /> follow every money rule <StarIcon /> par lines or fewer
          </p>
        </div>
      </div>

      <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {BUDGET_CATALOG.map((l, i) => {
          const stars = starsFor(p, "budget", l.id);
          const paid = isPaid(i);
          const locked = paid || (!unlockAll && i > 0 && starsFor(p, "budget", BUDGET_CATALOG[i - 1].id) === 0);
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
                aria-label={`Plan ${i + 1}: ${l.title}, ${l.concept}${paid ? ", class level, needs class password" : locked ? ", locked" : `, ${stars} stars`}`}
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
            Instructor mode — unlock every plan
          </label>
        ) : (
          <p>
            Plans 1–{FREE_LEVELS} are free.{" "}
            <button type="button" onClick={askUnlock} className="focus-ring rounded font-semibold text-amber underline-offset-4 hover:underline">
              Have a class password? Unlock all {BUDGET_CATALOG.length} →
            </button>
          </p>
        )}
      </div>
      <p className="mt-6 max-w-2xl text-xs text-white/45">
        Coins in Budget Quest are pretend money for practice. Real tip: pay for needs first, save a little every week, and keep some for surprises.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Play screen                                                          */
/* ------------------------------------------------------------------ */

function Play({ index, level, onBack, onNext }: { index: number; level: BudgetLevel; onBack: () => void; onNext: () => void }) {
  const storeKey = `codeship-budget-code-${level.id}`;
  const reduce = useReducedMotion();
  const [code, setCode] = useState(level.starter);
  const [result, setResult] = useState<BudgetResult | null>(null);
  const [shown, setShown] = useState(0);
  const [running, setRunning] = useState(false);
  const [score, setScore] = useState<BudgetScore | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [outcome, setOutcome] = useState<{ stars: number; xp: number; lines: number } | null>(null);
  const [confetti, setConfetti] = useState(0);
  const [log, setLog] = useState<string[]>([]);
  const editor = useRef<CodeEditorHandle>(null);
  const timer = useRef<number | null>(null);
  const fact = useDevFact(index);

  useEffect(() => {
    setCode(storageGet(storeKey) ?? level.starter);
    setResult(null);
    setShown(0);
    setScore(null);
    setOutcome(null);
    setShowHint(false);
    setLog([]);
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

  const rows = useMemo(() => (result ? result.weeks.slice(0, shown) : []), [result, shown]);
  const lastRow = rows[rows.length - 1];
  const wallet = lastRow ? lastRow.walletEnd : 0;
  const savings = lastRow ? lastRow.savingsEnd : 0;
  const bought = !!level.goal.buy && rows.some((r) => r.events.some((e) => e.kind === "spend" && e.label === level.goal.buy));
  const lines = countLines(code);

  const finish = useCallback(
    (res: BudgetResult) => {
      setRunning(false);
      const n = countLines(code);
      const sc = scoreBudget(level, res, n);
      setScore(sc);
      const out: string[] = [...res.logs];
      if (res.error) out.push(`⚠️ ${friendlyError(res.error, COMMANDS)}`);
      if (sc.stars > 0) {
        const reward = completeLevel("budget", level.id, sc.stars);
        setOutcome({ stars: sc.stars, xp: reward.xp, lines: n });
        setConfetti((c) => c + 1);
        out.push(`🎯 Goal reached after ${res.weeksUsed} week${res.weeksUsed === 1 ? "" : "s"}!`);
        const badges: string[] = ["goal-getter"];
        const p = getProgress();
        if (BUDGET_CATALOG.every((l) => (p.stars[`budget:${l.id}`] ?? 0) > 0)) badges.push("budget-boss");
        window.setTimeout(() => {
          badges.forEach((b) => {
            const badge = earnBadge(b);
            if (badge) celebrate({ badge });
          });
        }, 900);
      } else if (!res.error) {
        if (level.goal.buy) out.push(`The plan finished, but the ${level.goal.item} wasn’t bought yet. Use spend(…, "${level.goal.buy}").`);
        else
          out.push(
            `The plan finished with ${coins(res.savings)} saved. You need ${level.goal.savings} for the ${level.goal.item}. Try saving more each week!`,
          );
      }
      setLog(out);
    },
    [code, level],
  );

  const run = async () => {
    if (running) return;
    if (timer.current) window.clearInterval(timer.current);
    setOutcome(null);
    setScore(null);
    setRunning(true);
    setShown(0);
    setLog(["▶ Running your plan…"]);
    const first = earnBadge("hello-world");
    if (first) celebrate({ badge: first });
    const res = await runPlan(code, level);
    setResult(res);
    if (reduce || res.weeks.length === 0) {
      setShown(res.weeks.length);
      finish(res);
      return;
    }
    let i = 0;
    timer.current = window.setInterval(() => {
      i++;
      setShown(i);
      if (i >= res.weeks.length) {
        if (timer.current) window.clearInterval(timer.current);
        window.setTimeout(() => finish(res), 250);
      }
    }, WEEK_MS);
  };

  const reset = () => {
    if (timer.current) window.clearInterval(timer.current);
    setRunning(false);
    setResult(null);
    setShown(0);
    setScore(null);
    setLog([]);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:px-6">
      <Confetti fire={confetti} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <button type="button" onClick={onBack} className="focus-ring rounded-lg px-3 py-1.5 text-sm font-semibold text-white/70 hover:bg-white/10 hover:text-white">
          ← All plans
        </button>
        <span className="text-sm text-white/40">
          Plan {index + 1} of {BUDGET_CATALOG.length}
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {/* Left: brief + editor */}
        <section className="flex min-w-0 flex-col gap-4" aria-label="Mission and code">
          <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#262a48] to-[#1c1f35] p-5">
            <div className="flex flex-wrap items-center gap-2">
              <Pill tone="blue">{level.concept}</Pill>
              <Pill tone="green">
                {level.weeks} weeks · allowance {level.allowance}
              </Pill>
              <Pill tone="yellow">Par: {level.par} lines</Pill>
            </div>
            <h2 className="mt-3 font-display text-4xl leading-none text-white">{level.title}</h2>
            <p className="mt-2 flex items-start gap-2 font-semibold text-amber">
              <span className="shrink-0">
                <Art e="🎯" size={22} />
              </span>
              <span>{level.mission}</span>
            </p>
            {level.prices ? (
              <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Shop prices">
                {level.prices.map((price, i) => (
                  <li key={i} className="rounded-xl bg-black/20 p-2 text-center">
                    <span className="block text-[11px] text-white/60">{level.shops?.[i] ?? `Shop ${i + 1}`}</span>
                    <span className="font-display text-2xl text-white">{price}</span>
                    <span className="block font-mono text-[10px] text-sky-200">prices[{i}]</span>
                  </li>
                ))}
              </ul>
            ) : null}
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
            <details className="mt-2 rounded-2xl bg-black/20 p-3">
              <summary className="cursor-pointer list-none text-sm font-bold text-sky-200 marker:hidden">▸ Money commands</summary>
              <ul className="mt-2 space-y-1 text-xs text-white/75">
                <li>
                  <code className="text-amber">payday();</code> start a new week and get your allowance
                </li>
                <li>
                  <code className="text-amber">save(5);</code> move coins from your wallet into the jar
                </li>
                <li>
                  <code className="text-amber">spend(2, &quot;bus&quot;);</code> pay for something from your wallet
                </li>
                <li>
                  <code className="text-amber">earn(4, &quot;chores&quot;);</code> extra money, when the plan has a job
                </li>
                <li>
                  <code className="text-amber">wallet()</code>, <code className="text-amber">savings()</code>, <code className="text-amber">week()</code> read the numbers
                </li>
                <li>
                  <code className="text-amber">report(x);</code> and <code className="text-amber">log(x);</code> show an answer in the console
                </li>
              </ul>
            </details>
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
            <CodeEditor ref={editor} value={code} onChange={setCode} commands={COMMANDS} label={`Plan code for ${level.title}`} minLines={10} />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-white/50">
              <span>
                Lines of code: <strong className={lines <= level.par ? "text-emerald-300" : "text-orange-300"}>{lines}</strong> / par {level.par}
              </span>
              <span className="hidden md:inline">Tab indents · Esc then Tab to leave the editor</span>
            </div>
          </div>
        </section>

        {/* Right: jar, chart, controls */}
        <section className="flex min-w-0 flex-col gap-4" aria-label="Savings plan">
          <Jar level={level} savings={savings} wallet={wallet} bought={bought} />
          <WeekChart level={level} rows={rows} />

          <div className="flex flex-wrap items-center gap-2">
            <motion.button
              type="button"
              onClick={run}
              disabled={running}
              whileTap={{ scale: 0.95 }}
              className="focus-ring flex-1 rounded-2xl bg-amber px-6 py-3.5 font-display text-2xl text-navy shadow-[0_10px_30px_-10px_rgba(255,215,64,0.8)] transition hover:brightness-105 disabled:opacity-60 sm:flex-none"
            >
              {running ? "Running…" : "▶ Run plan"}
            </motion.button>
            <button type="button" onClick={reset} className="focus-ring rounded-2xl border border-white/15 px-4 py-3 text-sm font-semibold text-white hover:bg-white/10">
              ↺ Reset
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

          <div className="rounded-2xl border border-white/10 bg-white/5 p-3" aria-live="polite">
            <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">Star checklist</p>
            <ul className="space-y-1 text-sm text-white/85">
              <Check ok={score ? score.goalMet : null} text={level.goal.buy ? `Buy the ${level.goal.item}` : `Save ${level.goal.savings} for the ${level.goal.item}`} />
              {level.rules.map((r, i) => (
                <Check key={i} ok={score ? score.rules[i].ok : null} text={r.text} />
              ))}
              <Check ok={score ? score.linesOk : null} text={`${level.par} lines or fewer`} />
            </ul>
          </div>

          <Ledger rows={rows} />

          <div className="min-h-[80px] rounded-2xl border border-white/10 bg-black/30 p-3 font-mono text-xs leading-relaxed text-white/80" aria-live="polite" aria-label="Plan console">
            <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.2em] text-white/30">Console</p>
            {log.length ? (
              log.slice(-6).map((l, i) => (
                <p key={i} className={l.startsWith("⚠️") ? "text-orange-300" : ""}>
                  <ArtText text={l} />
                </p>
              ))
            ) : (
              <p className="text-white/40">Write your plan, then press Run. Errors show up here — they’re clues, not failures!</p>
            )}
          </div>
          <p className="text-xs text-white/40">Did you know? {fact}</p>
        </section>
      </div>

      <Modal open={!!outcome} onClose={() => setOutcome(null)} label="Plan complete">
        {outcome && score ? (
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-emerald-300">Goal reached</p>
            <div className="mt-2 flex justify-center">
              <Pic e={level.goal.emoji} size={56} />
            </div>
            <h3 className="mt-1 font-display text-5xl">{outcome.stars === 3 ? "Money master!" : outcome.stars === 2 ? "Smart saver!" : "You did it!"}</h3>
            <div className="mt-4">
              <Stars count={outcome.stars} size="text-5xl" animate />
            </div>
            <ul className="mx-auto mt-4 max-w-xs space-y-1 text-left text-sm text-white/80">
              <Check ok text={level.goal.buy ? `Bought the ${level.goal.item}` : `Saved for the ${level.goal.item}`} />
              <Check ok={score.rulesOk} text="Followed every money rule" />
              <Check ok={outcome.stars === 3} text={`${outcome.lines} lines (par ${level.par})`} />
            </ul>
            {outcome.stars < 3 ? (
              <p className="mt-3 text-sm text-amber/90">
                {outcome.stars === 1 ? "Check the star checklist: which money rule is still red?" : `Pro tip: can you do it in ${level.par} lines? Loops and ifs help!`}
              </p>
            ) : null}
            {outcome.xp ? <p className="mt-3 font-display text-3xl text-amber">+{outcome.xp} XP</p> : null}
            <div className="mt-6 flex flex-col gap-2 sm:flex-row">
              <button type="button" onClick={() => setOutcome(null)} className="focus-ring flex-1 rounded-2xl border border-white/15 px-4 py-3 font-semibold hover:bg-white/10">
                Improve my plan
              </button>
              {index < BUDGET_CATALOG.length - 1 ? (
                <button type="button" onClick={onNext} className="focus-ring flex-1 rounded-2xl bg-amber px-4 py-3 font-bold text-navy">
                  Next plan →
                </button>
              ) : (
                <button type="button" onClick={onBack} className="focus-ring flex-1 rounded-2xl bg-amber px-4 py-3 font-bold text-navy">
                  <Art e="🏆" size={20} /> All plans
                </button>
              )}
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

function Check({ ok, text }: { ok: boolean | null; text: string }) {
  return (
    <li className="flex items-start gap-2">
      <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center">
        {ok === null ? (
          <span className="inline-block h-4 w-4 rounded-md border-2 border-white/25" aria-hidden />
        ) : ok ? (
          <Art e="✅" size={20} alt="Done" />
        ) : (
          <Art e="❌" size={20} alt="Not yet" />
        )}
      </span>
      <span>{text}</span>
    </li>
  );
}

export function BudgetQuest() {
  const [index, setIndex] = useState<number | null>(null);
  const [unlockAll, setUnlockAll] = useState(false);
  const [asking, setAsking] = useState(false);
  const access = useLevelAccess("developers");
  // Plans 6+ come from the server only after the class password (see usePaidLevels).
  const paid = usePaidLevels<BudgetLevel>("budget", access.unlocked);
  const levels: BudgetLevel[] = paid.levels ? [...BUDGET_FREE_LEVELS, ...paid.levels] : BUDGET_FREE_LEVELS;
  const current = index === null ? undefined : levels[index];

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [index]);

  return (
    <>
      <ArcadeTopBar title="Budget Quest" emoji="🎯" semester="Ship It! Arcade · JavaScript" />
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
              <p>We couldn’t load this plan. Check your internet connection and try again.</p>
              <button type="button" onClick={() => setIndex(null)} className="focus-ring mt-4 rounded-xl border border-white/20 px-4 py-2 font-semibold text-white">
                ← All plans
              </button>
            </>
          ) : (
            <p>Loading plan…</p>
          )}
        </div>
      ) : (
        <Play
          key={index}
          index={index}
          level={current}
          onBack={() => setIndex(null)}
          onNext={() => {
            const next = Math.min(BUDGET_CATALOG.length - 1, index + 1);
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
