"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import {
  ALLOWED,
  CHECK_PAR,
  STYLE_CATALOG,
  STYLE_FREE_LEVELS,
  effectiveStyles,
  ruleProblem,
  ruleStatus,
  scoreStyle,
  type CssRule,
  type Part,
  type Prop,
  type StyleLevel,
  type StyleMap,
  type StyleScore,
} from "@/lib/games/style";
import { completeLevel, earnBadge, getProgress, starsFor, useProgress } from "@/lib/games/progress";
import { ArcadeTopBar, Confetti, Modal, Pill, RewardLayer, Stars, celebrate } from "./arcade-kit";
import { FREE_LEVELS, LockBadge, UnlockModal, useLevelAccess, usePaidLevels } from "./level-lock";
import { Art, StarIcon } from "./art";
import { TagTour } from "./tag-tour";

/* ------------------------------------------------------------------ */
/* Storage                                                              */
/* ------------------------------------------------------------------ */

interface Saved {
  rules: CssRule[];
  list: string[];
  checks: number;
}

function loadSaved(key: string): Saved | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const data = JSON.parse(raw) as Partial<Saved>;
    if (!Array.isArray(data.rules) || !Array.isArray(data.list)) return null;
    const rules = data.rules
      .filter((r): r is CssRule => !!r && typeof r.sel === "string" && typeof r.prop === "string" && typeof r.value === "string")
      .slice(0, 40);
    return { rules, list: data.list.filter((x): x is string => typeof x === "string").slice(0, 12), checks: Number(data.checks) || 0 };
  } catch {
    return null;
  }
}
function save(key: string, value: Saved) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
}

/* ------------------------------------------------------------------ */
/* Poster preview (React elements + whitelisted inline styles only)    */
/* ------------------------------------------------------------------ */

const PROP_TO_STYLE: Record<Prop, keyof CSSProperties> = {
  color: "color",
  "background-color": "backgroundColor",
  "font-size": "fontSize",
  "text-align": "textAlign",
  border: "border",
  padding: "padding",
  "list-style-type": "listStyleType",
};

/** Turns one part's declarations into inline styles, re-checking the whitelist. */
function toStyle(decls: Partial<Record<Prop, string>> | undefined): CSSProperties {
  const out: Record<string, string> = {};
  if (!decls) return out;
  for (const [prop, value] of Object.entries(decls) as [Prop, string][]) {
    if (ALLOWED[prop]?.includes(value)) out[PROP_TO_STYLE[prop]] = value;
  }
  return out as CSSProperties;
}

const BASE: Record<Part, CSSProperties> = {
  body: { backgroundColor: "#ffffff", color: "#001532", padding: "12px", textAlign: "left" },
  h1: { fontSize: "24px", lineHeight: 1.1, fontWeight: 800, margin: 0 },
  p: { fontSize: "16px", margin: "8px 0 0" },
  ".badge": { display: "inline-block", marginTop: 10, fontWeight: 800, fontSize: "16px", padding: "4px", borderRadius: 8 },
  ul: { margin: "8px 0 0", paddingLeft: 26, listStyleType: "disc" },
  li: { fontSize: "16px", margin: "2px 0" },
};

function Poster({
  level,
  styles,
  list,
  glow = [],
  label,
}: {
  level: StyleLevel;
  styles: StyleMap;
  list: string[];
  glow?: Part[];
  label: string;
}) {
  const g = (part: Part) => (glow.includes(part) ? "outline outline-4 outline-offset-2 outline-pink-400 motion-safe:animate-pulse" : "");
  const items = list.map((id) => level.items?.find((i) => i.id === id)).filter(Boolean) as NonNullable<StyleLevel["items"]>;
  return (
    <figure className="min-w-0" aria-label={label}>
      <figcaption className="mb-1.5 text-center text-xs font-bold uppercase tracking-[0.2em] text-white/60">{label}</figcaption>
      <div
        className={`keep-dark min-h-[220px] overflow-hidden rounded-2xl font-display shadow-lg ring-1 ring-black/10 ${g("body")}`}
        style={{ ...BASE.body, ...toStyle(styles.body) }}
      >
        <h3 className={`rounded ${g("h1")}`} style={{ ...BASE.h1, ...toStyle(styles.h1) }}>
          <Art e={level.poster.emoji} size="1em" className="mr-1" /> {level.poster.title}
        </h3>
        {level.poster.text ? (
          <p className={`rounded ${g("p")}`} style={{ ...BASE.p, ...toStyle(styles.p) }}>
            {level.poster.text}
          </p>
        ) : null}
        {level.poster.badge ? (
          <span className={g(".badge")} style={{ ...BASE[".badge"], ...toStyle(styles[".badge"]) }}>
            {level.poster.badge}
          </span>
        ) : null}
        {level.listTarget ? (
          <ul className={`min-h-[2rem] rounded ${g("ul")} ${g("li")}`} style={{ ...BASE.ul, ...toStyle(styles.ul) }}>
            {items.length ? (
              items.map((it, i) => (
                <li key={`${it.id}-${i}`} style={{ ...BASE.li, ...toStyle(styles.li) }}>
                  <Art e={it.emoji} size="1.1em" className="mr-1" />
                  {it.label}
                </li>
              ))
            ) : (
              <li style={{ ...BASE.li, listStyleType: "none", opacity: 0.5 }}>…</li>
            )}
          </ul>
        ) : null}
      </div>
    </figure>
  );
}

/* ------------------------------------------------------------------ */
/* Code panel                                                           */
/* ------------------------------------------------------------------ */

const PROBLEM_TEXT = {
  property: "browser skipped: unknown property",
  value: "browser skipped: missing value",
  selector: "browser skipped: unknown part",
};

function CodePanel({
  level,
  rules,
  list,
  showProblems,
  onRemove,
}: {
  level: StyleLevel;
  rules: CssRule[];
  list: string[];
  showProblems: boolean;
  onRemove: (i: number) => void;
}) {
  const status = ruleStatus(rules);
  const items = list.map((id) => level.items?.find((i) => i.id === id)?.label ?? id);
  return (
    <div className="keep-dark rounded-2xl border border-white/10 bg-[#0f1120] p-3 font-mono text-[13px] leading-6 text-white">
      {level.listTarget ? (
        <div className="mb-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">HTML</p>
          <pre className="overflow-x-auto whitespace-pre">
            <span className="text-pink-300">&lt;ul&gt;</span>
            {"\n"}
            {items.map((label, i) => (
              <span key={i}>
                {"  "}
                <span className="text-pink-300">&lt;li&gt;</span>
                <span className="text-white">{label}</span>
                <span className="text-pink-300">&lt;/li&gt;</span>
                {"\n"}
              </span>
            ))}
            <span className="text-pink-300">&lt;/ul&gt;</span>
          </pre>
        </div>
      ) : null}
      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">CSS</p>
      {rules.length ? (
        <ol className="mt-1 space-y-1" aria-label="Your CSS rules">
          {rules.map((r, i) => {
            const st = status[i];
            const problem = ruleProblem(r);
            return (
              <li key={i} className="flex min-w-0 items-center gap-2">
                <code className={`min-w-0 flex-1 overflow-x-auto whitespace-pre ${st === "overridden" ? "opacity-50 line-through" : ""}`}>
                  <span className="text-amber">{r.sel}</span> <span className="text-violet-300">{"{"}</span>{" "}
                  <span className={showProblems && problem === "property" ? "text-orange-300 underline decoration-wavy" : "text-sky-200"}>{r.prop}</span>
                  <span className="text-slate-300">:</span>{" "}
                  <span className="text-emerald-300">{r.value}</span>
                  {showProblems && problem === "value" ? <span className="text-orange-300 underline decoration-wavy">{"   "}</span> : null}
                  <span className="text-slate-300">;</span> <span className="text-violet-300">{"}"}</span>
                  {st === "overridden" ? <span className="ml-2 text-[11px] not-italic text-white/50">(a later rule wins)</span> : null}
                  {showProblems && problem ? <span className="ml-2 text-[11px] text-orange-300">⚠ {PROBLEM_TEXT[problem]}</span> : null}
                </code>
                <button
                  type="button"
                  onClick={() => onRemove(i)}
                  className="focus-ring shrink-0 rounded-lg px-2 py-1 hover:bg-white/10"
                  aria-label={`Remove rule ${r.sel} ${r.prop} ${r.value || "(no value)"}`}
                >
                  <Art e="🗑️" size={18} />
                </button>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="mt-1 text-white/40">{"/* no rules yet: tap below to add one */"}</p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Rule builder                                                         */
/* ------------------------------------------------------------------ */

function ChipButton({
  active,
  onClick,
  children,
  label,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={label}
      className={`focus-ring inline-flex min-h-[44px] items-center gap-2 rounded-xl border-2 px-3 py-2 font-mono text-sm font-bold transition ${
        active ? "border-amber bg-amber text-navy" : "border-white/15 bg-white/5 text-white hover:border-amber/60"
      }`}
    >
      {children}
    </button>
  );
}

function ValuePreview({ prop, value }: { prop: Prop; value: string }) {
  if (prop === "color" || prop === "background-color")
    return <span aria-hidden className="inline-block h-5 w-5 rounded-full ring-2 ring-white/40" style={{ backgroundColor: value }} />;
  if (prop === "border") return <span aria-hidden className="inline-block h-5 w-7 rounded" style={{ border: value }} />;
  if (prop === "list-style-type") {
    const sym: Record<string, string> = { disc: "●", circle: "○", square: "■", none: "∅" };
    return <span aria-hidden>{sym[value]}</span>;
  }
  return null;
}

function Builder({ level, onAdd }: { level: StyleLevel; onAdd: (r: CssRule) => void }) {
  const [sel, setSel] = useState<Part>(level.parts[0]);
  const [prop, setProp] = useState<Prop | null>(level.props.length === 1 ? level.props[0] : null);
  const [added, setAdded] = useState<string>("");
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
      <div role="group" aria-label="Step 1: pick a part">
        <p className="mb-1.5 text-xs font-bold text-white/60">
          <span className="mr-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-amber text-[11px] text-navy">1</span> Part
        </p>
        <div className="flex flex-wrap gap-2">
          {level.parts.map((p) => (
            <ChipButton key={p} active={sel === p} onClick={() => setSel(p)} label={`Part ${p}`}>
              {p}
            </ChipButton>
          ))}
        </div>
      </div>
      <div className="mt-3" role="group" aria-label="Step 2: pick a property">
        <p className="mb-1.5 text-xs font-bold text-white/60">
          <span className="mr-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-amber text-[11px] text-navy">2</span> Property
        </p>
        <div className="flex flex-wrap gap-2">
          {level.props.map((p) => (
            <ChipButton key={p} active={prop === p} onClick={() => setProp(p)} label={`Property ${p}`}>
              {p}
            </ChipButton>
          ))}
        </div>
      </div>
      <div className="mt-3" role="group" aria-label="Step 3: pick a value to add the rule">
        <p className="mb-1.5 text-xs font-bold text-white/60">
          <span className="mr-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-amber text-[11px] text-navy">3</span> Value
        </p>
        {prop ? (
          <div className="flex flex-wrap gap-2">
            {(level.values[prop] ?? []).map((v) => (
              <ChipButton
                key={v}
                active={false}
                onClick={() => {
                  onAdd({ sel, prop, value: v });
                  setAdded(`Added ${sel} { ${prop}: ${v}; }`);
                }}
                label={`Add ${sel} ${prop} ${v}`}
              >
                <ValuePreview prop={prop} value={v} /> {v}
              </ChipButton>
            ))}
          </div>
        ) : (
          <p className="text-sm text-white/50">Pick a property first.</p>
        )}
      </div>
      <p className="sr-only" aria-live="polite">
        {added}
      </p>
    </div>
  );
}

function ListBuilder({ level, list, setList }: { level: StyleLevel; list: string[]; setList: (l: string[]) => void }) {
  const items = level.items ?? [];
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= list.length) return;
    const next = list.slice();
    [next[i], next[j]] = [next[j], next[i]];
    setList(next);
  };
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
      <p className="mb-1.5 text-xs font-bold text-white/60">
        <Art e="📋" size={18} className="mr-1" /> Tap to add an &lt;li&gt;
      </p>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Add list items">
        {items.map((it) => (
          <button
            key={it.id}
            type="button"
            disabled={list.length >= 6}
            onClick={() => setList([...list, it.id])}
            className="focus-ring inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-white/15 bg-white/5 px-3 py-2 text-sm font-bold text-white hover:border-amber/60 disabled:opacity-40"
            aria-label={`Add ${it.label} to the list`}
          >
            <span aria-hidden>+</span> <Art e={it.emoji} size={22} /> {it.label}
          </button>
        ))}
      </div>
      {list.length ? (
        <ol className="mt-3 space-y-1.5" aria-label="Your list">
          {list.map((id, i) => {
            const it = items.find((x) => x.id === id);
            return (
              <li key={`${id}-${i}`} className="flex items-center gap-2 rounded-xl bg-black/20 px-2 py-1">
                <span className="flex-1 text-sm font-semibold text-white">
                  {i + 1}. <Art e={it?.emoji ?? ""} size={20} /> {it?.label ?? id}
                </span>
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="focus-ring rounded-lg px-2 py-1 text-white hover:bg-white/10 disabled:opacity-30" aria-label={`Move ${it?.label} up`}>
                  ▲
                </button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === list.length - 1} className="focus-ring rounded-lg px-2 py-1 text-white hover:bg-white/10 disabled:opacity-30" aria-label={`Move ${it?.label} down`}>
                  ▼
                </button>
                <button type="button" onClick={() => setList(list.filter((_, k) => k !== i))} className="focus-ring rounded-lg px-2 py-1 hover:bg-white/10" aria-label={`Remove ${it?.label}`}>
                  <Art e="🗑️" size={18} />
                </button>
              </li>
            );
          })}
        </ol>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Level select                                                         */
/* ------------------------------------------------------------------ */

function Criteria() {
  return (
    <ul className="mt-2 space-y-1 text-xs text-white/70">
      <li className="flex items-center gap-1.5"><StarIcon /> Your poster matches the plan</li>
      <li className="flex items-center gap-1.5"><StarIcon /> Matched in {CHECK_PAR} checks or fewer</li>
      <li className="flex items-center gap-1.5"><StarIcon /> Clean code: every rule is used</li>
    </ul>
  );
}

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
  const total = STYLE_CATALOG.reduce((s, l) => s + starsFor(p, "style", l.id), 0);
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-6">
      <div className="grid gap-8 md:grid-cols-[1.2fr_1fr] md:items-end">
        <div>
          <Pill tone="yellow">HTML &amp; CSS · Grades 2–3</Pill>
          <h2 className="mt-3 font-display text-4xl font-extrabold leading-none text-white md:text-5xl">Style Station</h2>
          <p className="mt-3 max-w-xl text-white/70">
            It’s launch day! Make each poster look just like <strong className="text-amber">the plan</strong>. Tap real CSS to change colours, sizes and borders, and build lists.
          </p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/50">Stars collected</p>
          <p className="mt-1 font-display text-4xl text-amber">
            {total} <span className="text-white/40">/ {STYLE_CATALOG.length * 3}</span>
          </p>
          <Criteria />
        </div>
      </div>

      <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {STYLE_CATALOG.map((l, i) => {
          const stars = starsFor(p, "style", l.id);
          const paid = isPaid(i);
          const locked = paid || (!unlockAll && i > 0 && starsFor(p, "style", STYLE_CATALOG[i - 1].id) === 0);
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
                    : "border-teal-400/40 bg-gradient-to-br from-[#203f4a] to-[#1d2036] shadow-[0_0_30px_-10px_rgba(45,212,191,0.6)] hover:border-teal-300"
                }`}
                aria-label={`Poster ${i + 1}: ${l.title}, ${l.concept}${paid ? ", class level, needs class password" : locked ? ", locked" : `, ${stars} stars`}`}
              >
                <span className="flex items-center justify-between">
                  <span className="font-display text-3xl leading-none text-white/30">{String(i + 1).padStart(2, "0")}</span>
                  {paid ? <Art e="🔑" size={20} /> : locked ? <Art e="🔒" size={20} /> : <Stars count={stars} size="text-base" />}
                </span>
                <span className="mt-3 font-mono text-[11px] font-bold tracking-[0.05em] text-teal-300">{l.concept}</span>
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
            Instructor mode — unlock every poster
          </label>
        ) : (
          <p>
            Posters 1–{FREE_LEVELS} are free.{" "}
            <button type="button" onClick={askUnlock} className="focus-ring rounded font-semibold text-amber underline-offset-4 hover:underline">
              Have a class password? Unlock all {STYLE_CATALOG.length} →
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

function Play({ index, level, onBack, onNext }: { index: number; level: StyleLevel; onBack: () => void; onNext: () => void }) {
  const storeKey = `codeship-style-${level.id}`;
  const [rules, setRules] = useState<CssRule[]>(level.start);
  const [list, setList] = useState<string[]>(level.listStart ?? []);
  const [checks, setChecks] = useState(0);
  const [result, setResult] = useState<StyleScore | null>(null);
  const [outcome, setOutcome] = useState<{ score: StyleScore; xp: number } | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [confetti, setConfetti] = useState(0);
  const [ready, setReady] = useState(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    const saved = loadSaved(storeKey);
    setRules(saved?.rules ?? level.start);
    setList(level.listEditable ? saved?.list ?? level.listStart ?? [] : level.listStart ?? []);
    setChecks(saved?.checks ?? 0);
    setResult(null);
    setOutcome(null);
    setShowHint(false);
    setReady(true);
  }, [storeKey, level]);

  useEffect(() => {
    if (ready) save(storeKey, { rules, list, checks });
  }, [ready, storeKey, rules, list, checks]);

  const mine = useMemo(() => effectiveStyles(rules), [rules]);
  const plan = useMemo(() => effectiveStyles(level.target), [level.target]);

  const edit = (next: CssRule[]) => {
    setRules(next);
    setResult(null);
  };

  const check = () => {
    const n = checks + 1;
    setChecks(n);
    const first = earnBadge("hello-world");
    if (first) celebrate({ badge: first });
    const score = scoreStyle(level, rules, list, n);
    setResult(score);
    if (!score.match) return;
    const reward = completeLevel("style", level.id, score.stars);
    setOutcome({ score, xp: reward.xp });
    setConfetti((c) => c + 1);
    const badges: string[] = [];
    if (level.listEditable) badges.push("list-maker");
    const p = getProgress();
    if (STYLE_CATALOG.every((l) => (p.stars[`style:${l.id}`] ?? 0) > 0)) badges.push("style-star");
    window.setTimeout(() => {
      badges.forEach((b) => {
        const badge = earnBadge(b);
        if (badge) celebrate({ badge });
      });
    }, 900);
  };

  const startOver = () => {
    setRules(level.start);
    setList(level.listStart ?? []);
    setChecks(0);
    setResult(null);
  };

  const message = !result
    ? "Make your poster look like the plan, then press Check."
    : result.match
    ? "It matches the plan!"
    : `Not yet! ${result.diffs.length === 1 ? "1 part looks" : `${result.diffs.length} parts look`} different. Look for the pink glow.${
        result.skipped ? ` The browser skipped ${result.skipped === 1 ? "1 rule" : `${result.skipped} rules`} it couldn’t read (⚠).` : ""
      }`;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:px-6">
      <Confetti fire={confetti} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <button type="button" onClick={onBack} className="focus-ring rounded-lg px-3 py-1.5 text-sm font-semibold text-white/70 hover:bg-white/10 hover:text-white">
          ← All posters
        </button>
        <span className="text-sm text-white/40">
          Poster {index + 1} of {STYLE_CATALOG.length}
        </span>
      </div>

      <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#262a48] to-[#1c1f35] p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Pill tone="blue">{level.concept}</Pill>
          <Pill tone="yellow">Checks: {checks} (★ in {CHECK_PAR})</Pill>
        </div>
        <h2 className="mt-3 font-display text-3xl leading-none text-white md:text-4xl">{level.title}</h2>
        <p className="mt-2 flex items-start gap-2 font-semibold text-amber">
          <Art e="🎯" size={22} className="shrink-0" /> {level.mission}
        </p>
        <details className="group mt-3 rounded-2xl bg-black/20 p-3 open:pb-4" open>
          <summary className="cursor-pointer list-none text-sm font-bold text-sky-200 marker:hidden">
            <span className="mr-1 inline-block transition group-open:rotate-90">▸</span> Learn it: {level.concept}
          </summary>
          <p className="mt-2 text-sm leading-relaxed text-white/80">{level.lesson}</p>
          <pre className="keep-dark mt-3 overflow-x-auto rounded-xl bg-[#0f1120] p-3 font-mono text-[13px] leading-6 text-emerald-200">{level.example}</pre>
        </details>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section className="flex min-w-0 flex-col gap-4" aria-label="Posters">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Poster level={level} styles={plan} list={level.listTarget ?? []} label="The plan" />
            <Poster level={level} styles={mine} list={list} glow={result && !result.match ? result.diffs : []} label="Your poster" />
          </div>
          <CodePanel level={level} rules={rules} list={list} showProblems={checks > 0} onRemove={(i) => edit(rules.filter((_, k) => k !== i))} />
        </section>

        <section className="flex min-w-0 flex-col gap-4" aria-label="Build your CSS">
          {level.listEditable ? (
            <ListBuilder
              level={level}
              list={list}
              setList={(l) => {
                setList(l);
                setResult(null);
              }}
            />
          ) : null}
          <Builder key={level.id} level={level} onAdd={(r) => edit([...rules, r])} />

          <div className="flex flex-wrap items-center gap-2">
            <motion.button
              type="button"
              onClick={check}
              whileTap={reduce ? undefined : { scale: 0.95 }}
              className="focus-ring flex-1 rounded-2xl bg-amber px-6 py-3.5 font-display text-2xl text-navy shadow-[0_10px_30px_-10px_rgba(255,215,64,0.8)] transition hover:brightness-105 sm:flex-none"
            >
              ✓ Check
            </motion.button>
            <button type="button" onClick={() => setShowHint((v) => !v)} aria-expanded={showHint} className="focus-ring rounded-2xl border border-white/15 px-4 py-3 text-sm font-semibold text-white hover:bg-white/10">
              <Art e="💡" size={18} /> Hint
            </button>
            <button type="button" onClick={startOver} className="focus-ring rounded-2xl border border-white/15 px-4 py-3 text-sm font-semibold text-white hover:bg-white/10">
              ↺ Start over
            </button>
          </div>

          {showHint ? (
            <motion.p initial={reduce ? false : { opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-amber/30 bg-amber/10 p-3 text-sm text-amber">
              <Art e="💡" size={22} className="mr-1" /> {level.hint}
            </motion.p>
          ) : null}

          <div
            className={`rounded-2xl border p-3 text-sm font-semibold ${
              result && !result.match ? "border-pink-400/40 bg-pink-400/10 text-pink-100" : "border-white/10 bg-black/30 text-white/80"
            }`}
            role="status"
            aria-live="polite"
          >
            <Art e={result ? (result.match ? "✅" : "🔍") : "🎨"} size={20} className="mr-1" /> {message}
          </div>
        </section>
      </div>

      <Modal open={!!outcome} onClose={() => setOutcome(null)} label="Poster complete">
        {outcome ? (
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-emerald-300">Poster complete</p>
            <h3 className="mt-1 font-display text-5xl">{outcome.score.stars === 3 ? "Perfect style!" : outcome.score.stars === 2 ? "Great job!" : "You did it!"}</h3>
            <div className="mt-4">
              <Stars count={outcome.score.stars} size="text-5xl" animate />
            </div>
            <ul className="mx-auto mt-4 max-w-xs space-y-1 text-left text-sm text-white/80">
              <li className="flex items-center gap-2"><Art e="✅" size={20} /> Matches the plan</li>
              <li className="flex items-center gap-2">
                {outcome.score.withinChecks ? <Art e="✅" size={20} /> : <span className="inline-block h-5 w-5 rounded-md border-2 border-white/20" />} {checks} {checks === 1 ? "check" : "checks"} ({CHECK_PAR} or fewer)
              </li>
              <li className="flex items-center gap-2">
                {outcome.score.clean ? <Art e="✅" size={20} /> : <span className="inline-block h-5 w-5 rounded-md border-2 border-white/20" />} Clean code: every rule is used
              </li>
            </ul>
            {!outcome.score.clean ? (
              <p className="mt-3 text-sm text-amber/90">Tip: remove the crossed-out or ⚠ rules with 🗑, then Check again.</p>
            ) : null}
            {outcome.xp ? <p className="mt-3 font-display text-3xl text-amber">+{outcome.xp} XP</p> : null}
            <div className="mt-6 flex flex-col gap-2 sm:flex-row">
              <button type="button" onClick={() => setOutcome(null)} className="focus-ring flex-1 rounded-2xl border border-white/15 px-4 py-3 font-semibold hover:bg-white/10">
                Keep styling
              </button>
              {index < STYLE_CATALOG.length - 1 ? (
                <button type="button" onClick={onNext} className="focus-ring flex-1 rounded-2xl bg-amber px-4 py-3 font-bold text-navy">
                  Next poster →
                </button>
              ) : (
                <button type="button" onClick={onBack} className="focus-ring flex-1 rounded-2xl bg-amber px-4 py-3 font-bold text-navy">
                  <Art e="🏆" size={20} /> All posters
                </button>
              )}
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

function PackSwitch({ pack, setPack }: { pack: "posters" | "tags"; setPack: (p: "posters" | "tags") => void }) {
  const tabs: { id: "posters" | "tags"; label: string }[] = [
    { id: "posters", label: "Launch posters" },
    { id: "tags", label: "Tag Tour" },
  ];
  return (
    <div className="mx-auto flex max-w-6xl flex-wrap gap-2 px-4 pt-6 md:px-6" role="tablist" aria-label="Style Station packs">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          aria-selected={pack === t.id}
          onClick={() => setPack(t.id)}
          className={`focus-ring rounded-full border-2 px-4 py-2 text-sm font-bold ${pack === t.id ? "border-amber bg-amber text-navy" : "border-white/15 text-white hover:border-amber/60"}`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function StyleStation() {
  const [pack, setPack] = useState<"posters" | "tags">("posters");
  const [index, setIndex] = useState<number | null>(null);
  const [unlockAll, setUnlockAll] = useState(false);
  const [asking, setAsking] = useState(false);
  const access = useLevelAccess("builders");
  // Posters 6+ come from the server only after the class password (see usePaidLevels).
  const paid = usePaidLevels<StyleLevel>("style", access.unlocked);
  const levels: StyleLevel[] = paid.levels ? [...STYLE_FREE_LEVELS, ...paid.levels] : STYLE_FREE_LEVELS;
  const current = index === null ? undefined : levels[index];

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [index]);

  return (
    <>
      <ArcadeTopBar title="Style Station" emoji="🎨" semester="Ship It! Arcade · HTML & CSS" />
      <RewardLayer />
      <PackSwitch pack={pack} setPack={(p) => { setPack(p); setIndex(null); }} />
      {pack === "tags" ? (
        <TagTour />
      ) : index === null || access.isLocked(index) ? (
        <LevelSelect
          onPick={setIndex}
          unlockAll={unlockAll && access.unlocked}
          setUnlockAll={setUnlockAll}
          isPaid={access.isLocked}
          unlocked={access.unlocked}
          askUnlock={() => setAsking(true)}
        />
      ) : !current ? (
        <div className="mx-auto max-w-md px-4 py-24 text-center text-white/70" aria-live="polite">
          {paid.failed ? (
            <>
              <p>We couldn’t load this poster. Check your internet connection and try again.</p>
              <button type="button" onClick={() => setIndex(null)} className="focus-ring mt-4 rounded-xl border border-white/20 px-4 py-2 font-semibold text-white">
                ← All posters
              </button>
            </>
          ) : (
            <p>Loading poster…</p>
          )}
        </div>
      ) : (
        <Play
          key={index}
          index={index}
          level={current}
          onBack={() => setIndex(null)}
          onNext={() => {
            const next = Math.min(STYLE_CATALOG.length - 1, index + 1);
            if (access.isLocked(next)) {
              setIndex(null);
              setAsking(true);
            } else setIndex(next);
          }}
        />
      )}
      <UnlockModal open={asking} onClose={() => setAsking(false)} program="builders" onUnlock={access.markUnlocked} />
    </>
  );
}
