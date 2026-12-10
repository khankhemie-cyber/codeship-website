"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import {
  ADVICE_INFO,
  WEATHER_INFO,
  WEATHER_LEVELS,
  WEATHER_PAR,
  adviceFor,
  condFromKey,
  condKey,
  condText,
  scoreWeather,
  type AdviceId,
  type Rule,
  type WeatherLevel,
  type WeatherScore,
} from "@/lib/games/weather";
import { completeLevel, earnBadge, getProgress, starsFor, useProgress } from "@/lib/games/progress";
import { ArcadeTopBar, Confetti, Pill, RewardLayer, Stars, celebrate } from "./arcade-kit";
import { Art } from "./art";

const selectClass = "focus-ring min-h-[44px] rounded-xl border-2 border-white/15 bg-[#1d2036] px-2 py-2 text-sm font-bold text-white";

function RuleRow({ rule, index, level, onChange, onMove, onRemove, last }: { rule: Rule; index: number; level: WeatherLevel; onChange: (r: Rule) => void; onMove: (d: number) => void; onRemove: () => void; last: boolean }) {
  const fixedWhen = !!rule.when && !level.editable && level.start[index]?.when;
  const fixedShow = !!rule.show && !level.editable && level.start[index]?.show;
  return (
    <li className="flex flex-wrap items-center gap-2 rounded-xl bg-black/20 px-2 py-2">
      <span className="font-display text-lg text-white/40">{index + 1}</span>
      <span className="font-bold text-pink-300">if</span>
      {fixedWhen ? (
        <span className="rounded-xl bg-white/10 px-3 py-2 text-sm font-bold text-white">{condText(rule.when)}</span>
      ) : (
        <select className={selectClass} value={condKey(rule.when)} onChange={(e) => onChange({ ...rule, when: condFromKey(e.target.value) })} aria-label={`Rule ${index + 1}: if`}>
          <option value="">…</option>
          {level.whens.map((c) => (
            <option key={condKey(c)} value={condKey(c)}>{condText(c)}</option>
          ))}
        </select>
      )}
      <span className="font-bold text-pink-300">then</span>
      {fixedShow ? (
        <span className="rounded-xl bg-white/10 px-3 py-2 text-sm font-bold text-white">{rule.show ? ADVICE_INFO[rule.show].label : "…"}</span>
      ) : (
        <select className={selectClass} value={rule.show ?? ""} onChange={(e) => onChange({ ...rule, show: (e.target.value || null) as AdviceId | null })} aria-label={`Rule ${index + 1}: then`}>
          <option value="">…</option>
          {level.shows.map((a) => (
            <option key={a} value={a}>{ADVICE_INFO[a].label}</option>
          ))}
        </select>
      )}
      <span className="ml-auto flex items-center gap-1">
        {level.movable ? (
          <>
            <button type="button" onClick={() => onMove(-1)} disabled={index === 0} className="focus-ring rounded-lg px-2 py-1 text-white hover:bg-white/10 disabled:opacity-30" aria-label={`Move rule ${index + 1} up`}>▲</button>
            <button type="button" onClick={() => onMove(1)} disabled={last} className="focus-ring rounded-lg px-2 py-1 text-white hover:bg-white/10 disabled:opacity-30" aria-label={`Move rule ${index + 1} down`}>▼</button>
          </>
        ) : null}
        {level.editable ? (
          <button type="button" onClick={onRemove} className="focus-ring rounded-lg px-2 py-1 hover:bg-white/10" aria-label={`Remove rule ${index + 1}`}><Art e="🗑️" size={18} /></button>
        ) : null}
      </span>
    </li>
  );
}

function Play({ level, index, onBack, onNext }: { level: WeatherLevel; index: number; onBack: () => void; onNext: () => void }) {
  const [rules, setRules] = useState<Rule[]>(level.start);
  const [temps, setTemps] = useState<number[]>(level.days.map((d) => d.temp));
  const [checks, setChecks] = useState(0);
  const [result, setResult] = useState<WeatherScore | null>(null);
  const [outcome, setOutcome] = useState<{ score: WeatherScore; xp: number } | null>(null);
  const [confetti, setConfetti] = useState(0);
  const reduce = useReducedMotion();

  useEffect(() => {
    setRules(level.start);
    setTemps(level.days.map((d) => d.temp));
    setChecks(0);
    setResult(null);
    setOutcome(null);
  }, [level]);

  const days = level.days.map((d, i) => ({ ...d, temp: temps[i] ?? d.temp }));
  const edit = (next: Rule[]) => {
    setRules(next);
    setResult(null);
  };
  const check = () => {
    const n = checks + 1;
    setChecks(n);
    // The check always uses the plan's own temperatures, so changing a day's number to explore does not change the answer.
    const score = scoreWeather(level, rules, n);
    setResult(score);
    if (!score.match) return;
    const reward = completeLevel("weather", level.id, score.stars);
    setOutcome({ score, xp: reward.xp });
    setConfetti((c) => c + 1);
    const p = getProgress();
    if (WEATHER_LEVELS.every((l) => (p.stars[`weather:${l.id}`] ?? 0) > 0)) {
      const badge = earnBadge("weather-wise");
      if (badge) window.setTimeout(() => celebrate({ badge }), 900);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 md:px-6">
      <Confetti fire={confetti} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <button type="button" onClick={onBack} className="focus-ring rounded-lg px-3 py-1.5 text-sm font-semibold text-white/70 hover:bg-white/10 hover:text-white">← Weather Wardrobe</button>
        <span className="text-sm text-white/40">Day {index + 1} of {WEATHER_LEVELS.length}</span>
      </div>
      <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#262a48] to-[#1c1f35] p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Pill tone="blue">{level.concept}</Pill>
          <Pill tone="yellow">{level.tier}</Pill>
          <Pill>Checks: {checks} (★ in {WEATHER_PAR})</Pill>
        </div>
        <h2 className="mt-3 font-display text-3xl leading-none text-white md:text-4xl">{level.title}</h2>
        <p className="mt-2 flex items-start gap-2 font-semibold text-amber"><Art e="🎯" size={22} className="shrink-0" /> {level.mission}</p>
        <details className="mt-3 rounded-2xl bg-black/20 p-3" open>
          <summary className="cursor-pointer list-none text-sm font-bold text-sky-200 marker:hidden">Learn it: {level.concept}</summary>
          <p className="mt-2 text-sm leading-relaxed text-white/80">{level.lesson}</p>
          <pre className="keep-dark mt-3 overflow-x-auto rounded-xl bg-[#0f1120] p-3 font-mono text-[13px] leading-6 text-emerald-200">{level.example}</pre>
        </details>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section aria-label="Days">
          <h3 className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-white/60">The days and what to wear</h3>
          <ul className="space-y-2">
            {days.map((d, i) => {
              const got = adviceFor(rules, d);
              const wrong = result && !result.match && result.wrong.includes(i);
              return (
                <li key={i} className={`flex flex-wrap items-center gap-3 rounded-2xl border p-3 ${wrong ? "border-pink-400/60 bg-pink-400/10" : "border-white/10 bg-white/5"}`}>
                  <span className="text-4xl" aria-hidden><Art e={WEATHER_INFO[d.weather].emoji} size="1em" /></span>
                  <span className="min-w-[7rem] text-sm font-bold text-white">{WEATHER_INFO[d.weather].label}, {d.temp}°</span>
                  <span className="text-sm text-white/70">Plan: <strong className="text-white">{ADVICE_INFO[d.want].label}</strong></span>
                  <span className="text-sm text-white/70" aria-live="polite">Your rules: <strong className={got === d.want ? "text-emerald-300" : "text-amber"}>{got ? ADVICE_INFO[got].label : "nothing yet"}</strong></span>
                  {level.id === "coat-or-tshirt" ? (
                    <label className="ml-auto flex items-center gap-1 text-xs text-white/60">
                      Try
                      <input type="number" min={-10} max={35} value={temps[i]} onChange={(e) => setTemps(temps.map((t, k) => (k === i ? Number(e.target.value) : t)))} className="w-16 rounded-lg border border-white/20 bg-[#1d2036] px-2 py-1 text-white" aria-label={`Change the temperature of day ${i + 1}`} />
                    </label>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-label="Your rules" className="flex flex-col gap-3">
          <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-white/60">Your rules (the first true rule wins)</h3>
          <ol className="space-y-2">
            {rules.map((r, i) => (
              <RuleRow key={i} rule={r} index={i} level={level} last={i === rules.length - 1} onChange={(n) => edit(rules.map((x, k) => (k === i ? n : x)))} onRemove={() => edit(rules.filter((_, k) => k !== i))} onMove={(d) => {
                const j = i + d;
                if (j < 0 || j >= rules.length) return;
                const next = rules.slice();
                [next[i], next[j]] = [next[j], next[i]];
                edit(next);
              }} />
            ))}
          </ol>
          {level.editable ? (
            <button type="button" disabled={rules.length >= level.maxRules} onClick={() => edit([...rules, { when: null, show: null }])} className="focus-ring self-start rounded-xl border-2 border-white/15 px-3 py-2 text-sm font-bold text-white hover:border-amber/60 disabled:opacity-40">
              + Add a rule
            </button>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <motion.button type="button" onClick={check} whileTap={reduce ? undefined : { scale: 0.95 }} className="focus-ring rounded-2xl bg-amber px-6 py-3 font-display text-2xl text-navy">✓ Check</motion.button>
            <button type="button" onClick={() => { setRules(level.start); setChecks(0); setResult(null); }} className="focus-ring rounded-2xl border border-white/15 px-4 py-3 text-sm font-semibold text-white hover:bg-white/10">↺ Start over</button>
          </div>
          <p className="text-sm text-white/60"><Art e="💡" size={18} /> {level.hint}</p>
          <div className={`rounded-2xl border p-3 text-sm font-semibold ${result && !result.match ? "border-pink-400/40 bg-pink-400/10 text-pink-100" : "border-white/10 bg-black/30 text-white/80"}`} role="status" aria-live="polite">
            {!result ? "Write your rules, then press Check." : result.match ? "Every day gets the right advice!" : `Not yet. ${result.wrong.length === 1 ? "1 day has" : `${result.wrong.length} days have`} the wrong advice (pink).`}
          </div>
        </section>
      </div>

      {outcome ? (
        <div className="mt-6 rounded-3xl border border-emerald-400/30 bg-emerald-400/10 p-6 text-center" role="status">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-emerald-300">Day complete</p>
          <h3 className="mt-1 font-display text-4xl text-white">{outcome.score.stars === 3 ? "Perfect rules!" : "You did it!"}</h3>
          <div className="mt-3 flex justify-center"><Stars count={outcome.score.stars} size="text-4xl" animate /></div>
          <ul className="mx-auto mt-3 max-w-xs space-y-1 text-left text-sm text-white/80">
            <li>✅ Every day gets the right advice</li>
            <li>{outcome.score.withinChecks ? "✅" : "⬜"} {checks} {checks === 1 ? "check" : "checks"} ({WEATHER_PAR} or fewer)</li>
            <li>{outcome.score.clean ? "✅" : "⬜"} Clean rules: every rule is used</li>
          </ul>
          {outcome.xp ? <p className="mt-2 font-display text-2xl text-amber">+{outcome.xp} XP</p> : null}
          <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
            <button type="button" onClick={onBack} className="focus-ring rounded-2xl border border-white/15 px-4 py-3 font-semibold hover:bg-white/10">All days</button>
            {index < WEATHER_LEVELS.length - 1 ? <button type="button" onClick={onNext} className="focus-ring rounded-2xl bg-amber px-4 py-3 font-bold text-navy">Next day →</button> : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Pack() {
  const [index, setIndex] = useState<number | null>(null);
  const p = useProgress();
  const total = WEATHER_LEVELS.reduce((s, l) => s + starsFor(p, "weather", l.id), 0);
  if (index !== null)
    return <Play key={index} level={WEATHER_LEVELS[index]} index={index} onBack={() => setIndex(null)} onNext={() => setIndex(Math.min(WEATHER_LEVELS.length - 1, index + 1))} />;
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-6">
      <Pill tone="yellow">If-then rules · Grades 2–3</Pill>
      <h2 className="mt-3 font-display text-4xl font-extrabold leading-none text-white md:text-5xl">Weather Wardrobe</h2>
      <p className="mt-3 max-w-xl text-white/70">Help the crew dress for the day. Write if-then rules so every kind of weather gets the right advice.</p>
      <p className="mt-3 font-display text-3xl text-amber">{total} <span className="text-white/40">/ {WEATHER_LEVELS.length * 3}</span></p>
      <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {WEATHER_LEVELS.map((l, i) => {
          const stars = starsFor(p, "weather", l.id);
          return (
            <li key={l.id}>
              <button type="button" onClick={() => setIndex(i)} className="focus-ring flex h-full w-full flex-col rounded-2xl border border-teal-400/40 bg-gradient-to-br from-[#203f4a] to-[#1d2036] p-4 text-left hover:border-teal-300" aria-label={`Day ${i + 1}: ${l.title}, ${l.concept}, ${l.tier}, ${stars} stars`}>
                <span className="flex items-center justify-between">
                  <span className="font-display text-3xl leading-none text-white/30">{String(i + 1).padStart(2, "0")}</span>
                  <Stars count={stars} size="text-base" />
                </span>
                <span className="mt-3 font-mono text-[11px] font-bold text-teal-300">{l.concept}</span>
                <span className="mt-0.5 text-lg font-bold text-white">{l.title}</span>
                <span className="mt-1 text-xs text-white/50">{l.tier} · class {i < 3 ? 4 : 6}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Weather Wardrobe (Builders, Semester 2): pick a day, write the if-then rules. */
export function WeatherWardrobe() {
  return (
    <>
      <ArcadeTopBar title="Weather Wardrobe" emoji="🌦️" semester="Ship It! Arcade · If-then rules" />
      <RewardLayer />
      <Pack />
    </>
  );
}
