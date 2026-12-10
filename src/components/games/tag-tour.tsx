"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useState } from "react";
import {
  TAG_INFO,
  TAG_TOUR_LEVELS,
  lineCode,
  nestOk,
  nextRound,
  pagesMatch,
  tagStars,
  tapStreak,
  unclosed,
  type PagePart,
  type Stage,
  type TagLevel,
  type TagName,
} from "@/lib/games/tags";
import { completeLevel, starsFor, useProgress } from "@/lib/games/progress";
import { Confetti, Pill, Stars } from "./arcade-kit";
import { Art } from "./art";

const TAGS: TagName[] = ["h1", "p", "img"];

/** The page, drawn from parts (never raw HTML). */
function PagePreview({ parts, label, glow = false }: { parts: PagePart[]; label: string; glow?: boolean }) {
  return (
    <figure className="min-w-0" aria-label={label}>
      <figcaption className="mb-1.5 text-center text-xs font-bold uppercase tracking-[0.2em] text-white/60">{label}</figcaption>
      <div className={`keep-dark min-h-[200px] rounded-2xl bg-white p-3 font-display text-[#001532] shadow-lg ring-1 ring-black/10 ${glow ? "outline outline-4 outline-offset-2 outline-pink-400" : ""}`}>
        {parts.length ? (
          parts.map((p, i) =>
            p.tag === "h1" ? (
              <h3 key={i} className="text-2xl font-extrabold leading-tight">{p.text}</h3>
            ) : p.tag === "p" ? (
              <p key={i} className="mt-2 text-base">{p.text}</p>
            ) : (
              <div key={i} className="mt-2 flex h-20 items-center justify-center rounded-xl bg-sky-100 text-4xl" role="img" aria-label={`Picture: ${p.text}`}>
                <Art e={p.emoji ?? "🖼️"} size="1.4em" />
              </div>
            ),
          )
        ) : (
          <p className="text-sm text-black/40">Nothing here yet.</p>
        )}
      </div>
    </figure>
  );
}

const codeOf = (parts: PagePart[]) =>
  parts.map((p) => (p.tag === "img" ? `<img alt="${p.text}">` : `<${p.tag}>${p.text}</${p.tag}>`)).join("\n");

function CodeBox({ text, label = "HTML" }: { text: string; label?: string }) {
  return (
    <div className="keep-dark rounded-2xl border border-white/10 bg-[#0f1120] p-3 font-mono text-[13px] leading-6 text-white">
      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">{label}</p>
      <pre className="overflow-x-auto whitespace-pre text-pink-200">{text || "<!-- nothing yet -->"}</pre>
    </div>
  );
}

const Btn = ({ onClick, children, label, disabled }: { onClick: () => void; children: React.ReactNode; label?: string; disabled?: boolean }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    aria-label={label}
    className="focus-ring inline-flex min-h-[44px] items-center gap-2 rounded-xl border-2 border-white/15 bg-white/5 px-3 py-2 font-mono text-sm font-bold text-white hover:border-amber/60 disabled:opacity-40"
  >
    {children}
  </button>
);

/** One stage. Calls onDone(mistakes) when it is solved. */
function StageView({ stage, onDone }: { stage: Stage; onDone: (mistakes: number) => void }) {
  const [answers, setAnswers] = useState<TagName[]>([]);
  const [page, setPage] = useState<PagePart[]>(stage.kind === "scramble" ? stage.start : []);
  const [closed, setClosed] = useState<number[]>([]);
  const [order, setOrder] = useState<string[]>(stage.kind === "nest" ? stage.start : []);
  const [mistakes, setMistakes] = useState(0);
  const [note, setNote] = useState("");

  const finish = (m: number) => {
    setNote("It matches the plan!");
    onDone(m);
  };

  if (stage.kind === "tap") {
    const st = tapStreak(stage, answers);
    const round = nextRound(stage, answers.length);
    return (
      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
        <p className="text-lg font-bold text-white" aria-live="polite">{round.ask}</p>
        <p className="mt-1 text-sm text-white/60">Right in a row: {st.streak} of {stage.streak}</p>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Pick a tag">
          {TAGS.map((t) => (
            <Btn
              key={t}
              label={`Tag ${t}`}
              onClick={() => {
                const next = [...answers, t];
                const s = tapStreak(stage, next);
                setAnswers(next);
                setMistakes(s.wrong);
                if (s.done) finish(s.wrong);
                else setNote(t === round.answer ? "Yes!" : `Not quite: ${TAG_INFO[round.answer].label} is ${TAG_INFO[round.answer].does}. The streak starts again.`);
              }}
            >
              <Art e={TAG_INFO[t].emoji} size={22} /> {TAG_INFO[t].label}
            </Btn>
          ))}
        </div>
        <p className="mt-3 text-sm text-amber" role="status">{note}</p>
      </div>
    );
  }

  if (stage.kind === "build") {
    const check = () => {
      if (pagesMatch(page, stage.plan)) finish(mistakes);
      else {
        setMistakes((m) => m + 1);
        setNote("Not yet. Compare your page with the plan, top to bottom.");
      }
    };
    return (
      <div className="grid gap-4 md:grid-cols-2">
        <PagePreview parts={stage.plan} label="The plan" />
        <div className="flex flex-col gap-3">
          <PagePreview parts={page} label="Your page" />
          <CodeBox text={codeOf(page)} />
          <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
            <p className="mb-1.5 text-xs font-bold text-white/60">Tap a tag card to add it</p>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Tag cards">
              {stage.tray.map((c, i) => (
                <Btn key={i} label={`Add ${TAG_INFO[c.tag].label}: ${c.text}`} onClick={() => { setPage([...page, c]); setNote(""); }}>
                  <Art e={TAG_INFO[c.tag].emoji} size={20} /> {TAG_INFO[c.tag].label} <span className="font-sans font-semibold text-white/70">{c.text}</span>
                </Btn>
              ))}
            </div>
            <div className="mt-2 flex gap-2">
              <Btn onClick={() => setPage(page.slice(0, -1))} disabled={!page.length} label="Undo the last card">↶ Undo</Btn>
              <Btn onClick={() => setPage([])} disabled={!page.length} label="Clear the page">Clear</Btn>
              <Btn onClick={check} label="Check the page">✓ Check</Btn>
            </div>
          </div>
          <p className="text-sm text-amber" role="status">{note}</p>
        </div>
      </div>
    );
  }

  if (stage.kind === "scramble") {
    const move = (i: number, d: number) => {
      const j = i + d;
      if (j < 0 || j >= page.length) return;
      const next = page.slice();
      [next[i], next[j]] = [next[j], next[i]];
      setPage(next);
      setNote("");
    };
    const check = () => {
      if (pagesMatch(page, stage.plan)) finish(mistakes);
      else {
        setMistakes((m) => m + 1);
        setNote("Not yet. Match the plan: which part comes first?");
      }
    };
    return (
      <div className="grid gap-4 md:grid-cols-2">
        <PagePreview parts={stage.plan} label="The plan" />
        <div className="flex flex-col gap-3">
          <PagePreview parts={page} label="Your page" />
          <ol className="space-y-1.5" aria-label="Page parts, top to bottom">
            {page.map((p, i) => (
              <li key={i} className="flex items-center gap-2 rounded-xl bg-black/20 px-2 py-1">
                <span className="flex-1 text-sm font-semibold text-white">{i + 1}. <span className="font-mono text-pink-300">{TAG_INFO[p.tag].label}</span> {p.text}</span>
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="focus-ring rounded-lg px-2 py-1 text-white hover:bg-white/10 disabled:opacity-30" aria-label={`Move ${p.text} up`}>▲</button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === page.length - 1} className="focus-ring rounded-lg px-2 py-1 text-white hover:bg-white/10 disabled:opacity-30" aria-label={`Move ${p.text} down`}>▼</button>
              </li>
            ))}
          </ol>
          <Btn onClick={check} label="Check the page">✓ Check</Btn>
          <p className="text-sm text-amber" role="status">{note}</p>
        </div>
      </div>
    );
  }

  if (stage.kind === "close") {
    const left = unclosed(stage, closed);
    const check = () => {
      if (!left.length) finish(mistakes);
      else {
        setMistakes((m) => m + 1);
        setNote(`${left.length === 1 ? "1 line is" : `${left.length} lines are`} still not closed.`);
      }
    };
    return (
      <div className="flex flex-col gap-3">
        <div className="keep-dark rounded-2xl border border-white/10 bg-[#0f1120] p-3 font-mono text-[13px] text-white">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">HTML</p>
          <ul className="mt-1 space-y-1.5">
            {stage.lines.map((l, i) => {
              const isClosed = l.closed || closed.includes(i);
              return (
                <li key={i} className="flex items-center gap-2">
                  <code className={`flex-1 overflow-x-auto whitespace-pre ${isClosed ? "text-emerald-200" : "text-orange-300"}`}>{lineCode(l, isClosed)}</code>
                  {!isClosed ? (
                    <button type="button" onClick={() => { setClosed([...closed, i]); setNote(""); }} className="focus-ring rounded-lg bg-amber px-3 py-1 text-xs font-bold text-navy" aria-label={`Close the ${l.tag} tag on line ${i + 1}`}>
                      Close it
                    </button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
        <PagePreview parts={stage.lines.map((l, i) => ({ tag: l.tag, text: l.text + (l.closed || closed.includes(i) ? "" : " …and everything after") }))} label="The page" glow={left.length > 0 && mistakes > 0} />
        <Btn onClick={check} label="Check the code">✓ Check</Btn>
        <p className="text-sm text-amber" role="status">{note}</p>
      </div>
    );
  }

  // nest
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= order.length) return;
    const next = order.slice();
    [next[i], next[j]] = [next[j], next[i]];
    setOrder(next);
    setNote("");
  };
  const check = () => {
    if (nestOk(stage, order)) finish(mistakes);
    else {
      setMistakes((m) => m + 1);
      setNote("Not yet. The last tag you open is the first one you close.");
    }
  };
  return (
    <div className="flex flex-col gap-3">
      <CodeBox text={order.join("")} />
      <ol className="space-y-1.5" aria-label="Tags, left to right">
        {order.map((t, i) => (
          <li key={i} className="flex items-center gap-2 rounded-xl bg-black/20 px-2 py-1">
            <code className="flex-1 font-mono text-sm text-pink-300">{t}</code>
            <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="focus-ring rounded-lg px-2 py-1 text-white hover:bg-white/10 disabled:opacity-30" aria-label={`Move ${t} earlier`}>▲</button>
            <button type="button" onClick={() => move(i, 1)} disabled={i === order.length - 1} className="focus-ring rounded-lg px-2 py-1 text-white hover:bg-white/10 disabled:opacity-30" aria-label={`Move ${t} later`}>▼</button>
          </li>
        ))}
      </ol>
      <Btn onClick={check} label="Check the code">✓ Check</Btn>
      <p className="text-sm text-amber" role="status">{note}</p>
    </div>
  );
}

function Play({ level, index, onBack, onNext }: { level: TagLevel; index: number; onBack: () => void; onNext: () => void }) {
  const [stage, setStage] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [done, setDone] = useState<{ stars: number; xp: number } | null>(null);
  const [confetti, setConfetti] = useState(0);
  const [passed, setPassed] = useState(false);
  const reduce = useReducedMotion();
  const current = level.stages[stage];

  useEffect(() => {
    setStage(0);
    setMistakes(0);
    setDone(null);
    setPassed(false);
  }, [level.id]);

  const stageDone = (m: number) => {
    const total = mistakes + m;
    setMistakes(total);
    const cleared = stage + 1;
    const stars = tagStars(level, cleared, total);
    const reward = completeLevel("style", level.id, stars);
    setConfetti((c) => c + 1);
    if (cleared >= level.stages.length) setDone({ stars, xp: reward.xp });
    else setPassed(true);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 md:px-6">
      <Confetti fire={confetti} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <button type="button" onClick={onBack} className="focus-ring rounded-lg px-3 py-1.5 text-sm font-semibold text-white/70 hover:bg-white/10 hover:text-white">← Tag Tour</button>
        <span className="text-sm text-white/40">Stop {index + 1} of {TAG_TOUR_LEVELS.length}</span>
      </div>
      <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#262a48] to-[#1c1f35] p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Pill tone="blue">{level.concept}</Pill>
          <Pill tone="yellow">{current.tier}</Pill>
          {level.stages.length > 1 ? <Pill>Step {stage + 1} of {level.stages.length}</Pill> : null}
        </div>
        <h2 className="mt-3 font-display text-3xl leading-none text-white md:text-4xl">{level.title}</h2>
        <p className="mt-2 flex items-start gap-2 font-semibold text-amber"><Art e="🎯" size={22} className="shrink-0" /> {level.mission}</p>
        <details className="group mt-3 rounded-2xl bg-black/20 p-3" open>
          <summary className="cursor-pointer list-none text-sm font-bold text-sky-200 marker:hidden">Learn it: {level.concept}</summary>
          <p className="mt-2 text-sm leading-relaxed text-white/80">{level.lesson}</p>
          <pre className="keep-dark mt-3 overflow-x-auto rounded-xl bg-[#0f1120] p-3 font-mono text-[13px] leading-6 text-emerald-200">{level.example}</pre>
        </details>
        <p className="mt-3 text-sm text-white/60"><Art e="💡" size={18} /> {level.hint}</p>
      </div>
      <div className="mt-6">
        {done ? (
          <motion.div initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-3xl border border-emerald-400/30 bg-emerald-400/10 p-6 text-center" role="status">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-emerald-300">Stop complete</p>
            <h3 className="mt-1 font-display text-4xl text-white">{done.stars === 3 ? "Perfect tags!" : "You did it!"}</h3>
            <div className="mt-3 flex justify-center"><Stars count={done.stars} size="text-4xl" animate /></div>
            {done.xp ? <p className="mt-2 font-display text-2xl text-amber">+{done.xp} XP</p> : null}
            <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
              <button type="button" onClick={onBack} className="focus-ring rounded-2xl border border-white/15 px-4 py-3 font-semibold hover:bg-white/10">All stops</button>
              {index < TAG_TOUR_LEVELS.length - 1 ? <button type="button" onClick={onNext} className="focus-ring rounded-2xl bg-amber px-4 py-3 font-bold text-navy">Next stop →</button> : null}
            </div>
          </motion.div>
        ) : passed ? (
          <div className="rounded-3xl border border-emerald-400/30 bg-emerald-400/10 p-6 text-center" role="status">
            <p className="font-display text-3xl text-white">{current.tier} step done!</p>
            <p className="mt-1 text-white/70">One more step to go.</p>
            <button type="button" onClick={() => { setStage(stage + 1); setPassed(false); }} className="focus-ring mt-4 rounded-2xl bg-amber px-4 py-3 font-bold text-navy">
              Next step →
            </button>
          </div>
        ) : (
          <StageView key={`${level.id}-${stage}`} stage={current} onDone={stageDone} />
        )}
      </div>
    </div>
  );
}

/** The Tag Tour pack of Style Station: pick a stop, then play it. */
export function TagTour() {
  const [index, setIndex] = useState<number | null>(null);
  const p = useProgress();
  const total = TAG_TOUR_LEVELS.reduce((s, l) => s + starsFor(p, "style", l.id), 0);
  if (index !== null)
    return <Play key={index} level={TAG_TOUR_LEVELS[index]} index={index} onBack={() => setIndex(null)} onNext={() => setIndex(Math.min(TAG_TOUR_LEVELS.length - 1, index + 1))} />;
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-6">
      <Pill tone="yellow">HTML · Grades 2–3</Pill>
      <h2 className="mt-3 font-display text-4xl font-extrabold leading-none text-white md:text-5xl">Tag Tour</h2>
      <p className="mt-3 max-w-xl text-white/70">Visit the tags that build a page: the title, the paragraph and the picture. Close every one, and put the page in order.</p>
      <p className="mt-3 font-display text-3xl text-amber">{total} <span className="text-white/40">/ {TAG_TOUR_LEVELS.length * 3}</span></p>
      <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {TAG_TOUR_LEVELS.map((l, i) => {
          const stars = starsFor(p, "style", l.id);
          return (
            <li key={l.id}>
              <button
                type="button"
                onClick={() => setIndex(i)}
                className="focus-ring flex h-full w-full flex-col rounded-2xl border border-teal-400/40 bg-gradient-to-br from-[#203f4a] to-[#1d2036] p-4 text-left hover:border-teal-300"
                aria-label={`Stop ${i + 1}: ${l.title}, ${l.concept}, ${stars} stars`}
              >
                <span className="flex items-center justify-between">
                  <span className="font-display text-3xl leading-none text-white/30">{String(i + 1).padStart(2, "0")}</span>
                  <Stars count={stars} size="text-base" />
                </span>
                <span className="mt-3 font-mono text-[11px] font-bold text-teal-300">{l.concept}</span>
                <span className="mt-0.5 text-lg font-bold text-white">{l.title}</span>
                <span className="mt-1 text-xs text-white/50">{l.stages.map((s) => s.tier).join(" · ")}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
