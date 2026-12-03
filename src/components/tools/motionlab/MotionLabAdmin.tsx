"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { MOTION_GAMES } from "@/lib/motionlab/list";

/**
 * Owner-only admin for Motion Lab licences. Sign-in uses the instructor
 * password (QUIZ_INSTRUCTOR_PASSWORD). Every change is checked on the server.
 */

type Org = { id: string; name: string; device_seats: number; starts: string; expires: string; active: number };
type Inst = { id: string; org_id: string; email: string; name: string; active: number; must_change: number; last_login: string | null };
type Dev = { id: string; org_id: string; label: string; status: string; created: string; last_seen: string | null; instructor: string | null };
type Use = { org_id: string; game: string; sessions: number; minutes: number };
type Data = { orgs: Org[]; instructors: Inst[]; devices: Dev[]; usage: Use[] };

const ERRORS: Record<string, string> = {
  org_fields: "Check the licence name, number of laptops (1 to 100) and dates.",
  seats_below_approved: "More laptops are already approved than that. Remove one first.",
  instructor_fields: "Add a name and a valid email.",
  email_taken: "That email already has an account.",
  org_missing: "Pick a licence for this instructor.",
  seats_full: "This licence has no laptop places left. Raise the number or remove a laptop.",
  not_configured: "The Motion Lab database isn't connected yet (MOTION_DB). See docs/motion-lab.md.",
};

const card = "rounded-2xl border border-white/10 bg-white/[0.04] p-5";
const field = "mt-1 w-full rounded-lg border border-white/15 bg-white/5 px-2.5 py-2 text-sm outline-none focus:border-[#F0D030]";
const btn = "rounded-full bg-[#F0D030] px-4 py-2 text-sm font-extrabold text-[#001432] disabled:opacity-60";
const link = "text-sm font-bold text-[#F0D030] underline-offset-4 hover:underline disabled:opacity-50";
const day = (iso: string | null) => (iso ? iso.slice(0, 10) : "never");
const today = () => new Date().toISOString().slice(0, 10);
const yearOn = () => new Date(Date.now() + 365 * 86400_000).toISOString().slice(0, 10);
const emptyOrg = { id: "", name: "", device_seats: "2", starts: "", expires: "", active: true };

export default function MotionLabAdmin() {
  const [state, setState] = useState<"checking" | "signin" | "ready">("checking");
  const [data, setData] = useState<Data | null>(null);
  const [pw, setPw] = useState("");
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const [temp, setTemp] = useState<{ who: string; password: string } | null>(null);
  const [org, setOrg] = useState({ ...emptyOrg, starts: today(), expires: yearOn() });
  const [inst, setInst] = useState({ name: "", email: "", org_id: "" });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const r = await fetch("/api/motion-lab/admin/", { cache: "no-store" });
    const d = (await r.json().catch(() => ({}))) as Data & { ok?: boolean; error?: string };
    if (r.status === 401) return setState("signin");
    if (!d.ok) {
      setMsg({ text: ERRORS[d.error ?? ""] ?? "Something went wrong.", bad: true });
      return setState("ready");
    }
    setData(d);
    setState("ready");
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  async function act(body: Record<string, unknown>, done?: string) {
    setBusy(true);
    setMsg(null);
    const r = await fetch("/api/motion-lab/admin/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const d = (await r.json().catch(() => ({}))) as Data & { ok?: boolean; error?: string; tempPassword?: string };
    setBusy(false);
    if (!d.ok) {
      setMsg({ text: ERRORS[d.error ?? ""] ?? "That change didn't save.", bad: true });
      return false;
    }
    setData(d);
    if (done) setMsg({ text: done });
    return d;
  }

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const r = await fetch("/api/quizzes/instructor-login/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: pw }),
    });
    setBusy(false);
    setPw("");
    if (!r.ok) return setMsg({ text: "That password didn't work.", bad: true });
    setMsg(null);
    load();
  }

  const orgName = (id: string) => data?.orgs.find((o) => o.id === id)?.name ?? "—";
  const gameName = (id: string) => MOTION_GAMES.find((g) => g.id === id)?.title ?? id;
  const pending = data?.devices.filter((d) => d.status === "pending") ?? [];
  const approved = data?.devices.filter((d) => d.status === "approved") ?? [];

  return (
    <div className="min-h-[100dvh] bg-[#000a1e] text-[#E6EDF7]">
      <header className="flex items-center gap-3 border-b border-white/10 bg-[#001432] px-4 py-2">
        <h1 className="font-display text-lg font-extrabold">
          Motion Lab <span className="text-[#F0D030]">admin</span>
        </h1>
        <Link href="/tools/motion-lab/" className="ml-auto text-sm font-bold text-white/60 hover:text-white">
          Back to games
        </Link>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8">
        {msg && (
          <p role={msg.bad ? "alert" : "status"} className={`rounded-xl px-4 py-3 text-sm ${msg.bad ? "bg-[#7f1d1d]/40 text-[#FECACA]" : "bg-[#14532d]/40 text-[#BBF7D0]"}`}>
            {msg.text}
          </p>
        )}

        {state === "signin" && (
          <form onSubmit={signIn} className={`${card} max-w-md`}>
            <h2 className="font-display text-2xl font-extrabold">Owner sign-in</h2>
            <label htmlFor="adm-pw" className="mt-4 block text-sm font-bold">Owner password</label>
            <input id="adm-pw" type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} className={field} required />
            <button type="submit" disabled={busy} className={`${btn} mt-4`}>Sign in</button>
          </form>
        )}

        {state === "ready" && data && (
          <>
            {temp && (
              <div className={`${card} border-[#F0D030]/60`} role="status">
                <p className="text-sm font-bold">Temporary password for {temp.who}</p>
                <p className="mt-1 font-mono text-2xl tracking-wide text-[#F0D030]">{temp.password}</p>
                <p className="mt-1 text-xs text-white/60">Shown once. Give it to them in person or by phone; they choose their own at first sign-in.</p>
                <button type="button" className={`${link} mt-2`} onClick={() => setTemp(null)}>Done</button>
              </div>
            )}

            <section className={card} aria-labelledby="h-pending">
              <h2 id="h-pending" className="font-display text-xl font-extrabold">Laptops waiting for approval</h2>
              {pending.length === 0 ? (
                <p className="mt-2 text-sm text-white/60">None right now.</p>
              ) : (
                <ul className="mt-3 divide-y divide-white/10">
                  {pending.map((d) => (
                    <li key={d.id} className="flex flex-wrap items-center gap-3 py-2.5 text-sm">
                      <span className="font-bold">{d.label}</span>
                      <span className="text-white/60">{orgName(d.org_id)} · {d.instructor ?? "—"} · asked {day(d.created)}</span>
                      <span className="ml-auto flex gap-4">
                        <button type="button" disabled={busy} className={link} onClick={() => act({ action: "approveDevice", id: d.id }, `${d.label} approved.`)}>Approve</button>
                        <button type="button" disabled={busy} className={link} onClick={() => act({ action: "revokeDevice", id: d.id }, `${d.label} declined.`)}>Decline</button>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className={card} aria-labelledby="h-lic">
              <h2 id="h-lic" className="font-display text-xl font-extrabold">Licences</h2>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-white/60">
                    <tr><th className="py-1.5 pr-3">Name</th><th className="pr-3">Laptops</th><th className="pr-3">Active dates</th><th className="pr-3">Status</th><th /></tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {data.orgs.map((o) => {
                      const used = approved.filter((d) => d.org_id === o.id).length;
                      const live = o.active && o.starts <= today() && today() <= o.expires;
                      return (
                        <tr key={o.id}>
                          <td className="py-2 pr-3 font-bold">{o.name}</td>
                          <td className="pr-3">{used} of {o.device_seats}</td>
                          <td className="pr-3">{o.starts} to {o.expires}</td>
                          <td className="pr-3">{live ? "Live" : o.active ? "Outside dates" : "Switched off"}</td>
                          <td className="whitespace-nowrap text-right">
                            <button type="button" className={link} onClick={() => setOrg({ id: o.id, name: o.name, device_seats: String(o.device_seats), starts: o.starts, expires: o.expires, active: !!o.active })}>Edit</button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <form
                className="mt-4 grid gap-3 sm:grid-cols-6"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const ok = await act({ action: "saveOrg", ...org, device_seats: Number(org.device_seats) }, org.id ? "Licence updated." : "Licence added.");
                  if (ok) setOrg({ ...emptyOrg, starts: today(), expires: yearOn() });
                }}
              >
                <label className="text-xs font-bold sm:col-span-2">{org.id ? "Edit licence" : "New licence"} name
                  <input className={field} value={org.name} onChange={(e) => setOrg({ ...org, name: e.target.value })} placeholder="e.g. CODEship Academy" required />
                </label>
                <label className="text-xs font-bold">Laptops
                  <input className={field} type="number" min={1} max={100} value={org.device_seats} onChange={(e) => setOrg({ ...org, device_seats: e.target.value })} required />
                </label>
                <label className="text-xs font-bold">Starts
                  <input className={field} type="date" value={org.starts} onChange={(e) => setOrg({ ...org, starts: e.target.value })} required />
                </label>
                <label className="text-xs font-bold">Expires
                  <input className={field} type="date" value={org.expires} onChange={(e) => setOrg({ ...org, expires: e.target.value })} required />
                </label>
                <div className="flex flex-col justify-end gap-2">
                  <label className="flex items-center gap-2 text-xs font-bold">
                    <input type="checkbox" checked={org.active} onChange={(e) => setOrg({ ...org, active: e.target.checked })} /> On
                  </label>
                  <button type="submit" disabled={busy} className={btn}>{org.id ? "Save" : "Add"}</button>
                </div>
              </form>
            </section>

            <section className={card} aria-labelledby="h-inst">
              <h2 id="h-inst" className="font-display text-xl font-extrabold">Instructors</h2>
              <ul className="mt-3 divide-y divide-white/10">
                {data.instructors.map((i) => (
                  <li key={i.id} className="flex flex-wrap items-center gap-3 py-2.5 text-sm">
                    <span className="font-bold">{i.name}</span>
                    <span className="text-white/60">{i.email} · {orgName(i.org_id)} · last sign-in {day(i.last_login)}{i.must_change ? " · temporary password" : ""}{i.active ? "" : " · switched off"}</span>
                    <span className="ml-auto flex gap-4">
                      <button
                        type="button"
                        disabled={busy}
                        className={link}
                        onClick={async () => {
                          const d = await act({ action: "resetPassword", id: i.id });
                          if (d && d.tempPassword) setTemp({ who: i.name, password: d.tempPassword });
                        }}
                      >
                        Reset password
                      </button>
                      <button type="button" disabled={busy} className={link} onClick={() => act({ action: "setInstructorActive", id: i.id, active: !i.active }, i.active ? `${i.name} switched off and signed out.` : `${i.name} switched on.`)}>
                        {i.active ? "Switch off" : "Switch on"}
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
              <form
                className="mt-4 grid gap-3 sm:grid-cols-4"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const d = await act({ action: "addInstructor", ...inst });
                  if (d && d.tempPassword) {
                    setTemp({ who: inst.name, password: d.tempPassword });
                    setInst({ name: "", email: "", org_id: inst.org_id });
                  }
                }}
              >
                <label className="text-xs font-bold">Name<input className={field} value={inst.name} onChange={(e) => setInst({ ...inst, name: e.target.value })} required /></label>
                <label className="text-xs font-bold">Email<input className={field} type="email" value={inst.email} onChange={(e) => setInst({ ...inst, email: e.target.value })} required /></label>
                <label className="text-xs font-bold">Licence
                  <select className={field} value={inst.org_id} onChange={(e) => setInst({ ...inst, org_id: e.target.value })} required>
                    <option value="">Choose…</option>
                    {data.orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                  </select>
                </label>
                <div className="flex items-end"><button type="submit" disabled={busy || data.orgs.length === 0} className={btn}>Add instructor</button></div>
              </form>
            </section>

            <section className={card} aria-labelledby="h-dev">
              <h2 id="h-dev" className="font-display text-xl font-extrabold">Approved laptops</h2>
              {approved.length === 0 ? (
                <p className="mt-2 text-sm text-white/60">None yet.</p>
              ) : (
                <ul className="mt-3 divide-y divide-white/10">
                  {approved.map((d) => (
                    <li key={d.id} className="flex flex-wrap items-center gap-3 py-2.5 text-sm">
                      <span className="font-bold">{d.label}</span>
                      <span className="text-white/60">{orgName(d.org_id)} · last used {day(d.last_seen)}</span>
                      <button type="button" disabled={busy} className={`${link} ml-auto`} onClick={() => act({ action: "revokeDevice", id: d.id }, `${d.label} removed. It stops within 4 minutes.`)}>Remove</button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className={card} aria-labelledby="h-use">
              <h2 id="h-use" className="font-display text-xl font-extrabold">Use in the last 30 days</h2>
              <p className="mt-1 text-xs text-white/50">Counts games opened and minutes played per licence. Nothing about children is recorded.</p>
              {data.usage.length === 0 ? (
                <p className="mt-2 text-sm text-white/60">No games played yet.</p>
              ) : (
                <table className="mt-3 w-full text-left text-sm">
                  <thead className="text-white/60"><tr><th className="py-1.5 pr-3">Licence</th><th className="pr-3">Game</th><th className="pr-3">Times opened</th><th>Minutes</th></tr></thead>
                  <tbody className="divide-y divide-white/10">
                    {data.usage.map((u) => (
                      <tr key={`${u.org_id}-${u.game}`}><td className="py-2 pr-3">{orgName(u.org_id)}</td><td className="pr-3">{gameName(u.game)}</td><td className="pr-3">{u.sessions}</td><td>{u.minutes ?? 0}</td></tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
