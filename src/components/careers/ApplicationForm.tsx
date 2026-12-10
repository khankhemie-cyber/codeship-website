"use client";

import { useEffect, useRef, useState } from "react";
import { CAREER_AREAS, CAREERS_EMAIL, CAREERS_HUBSPOT_FORM_ID, ROLES, type RoleSlug } from "@/config/careers";
import { HUBSPOT_PORTAL_ID } from "@/components/HubSpotForm";
import { USE_AGENT_FORMS, agentFormEndpoint } from "@/config/forms";

const CONFIRMATIONS = [
  { name: "careers_work_authorization", text: "I am legally able to work in Canada without sponsorship." },
  { name: "careers_vsc", text: "I am able to obtain a current Vulnerable Sector Check." },
];

/** Fired by ApplyButton so the form can preselect the role a visitor chose. */
export const ROLE_EVENT = "careers:select-role";

const FORMATS = [
  { value: "Online", label: "Online" },
  { value: "In person", label: "In person" },
  { value: "Both", label: "Both" },
];

const inputClass =
  "w-full px-4 py-3 text-base text-[#001532] bg-white border-2 border-gray-300 outline-none focus:border-[#138A9A] transition-colors";
const labelClass = "block text-sm font-bold text-[#001532] mb-2";
const hintClass = "text-sm text-gray-600 mt-1.5";

type Status = "idle" | "sending" | "sent" | "error";

export default function ApplicationForm({ defaultRole }: { defaultRole?: RoleSlug }) {
  const [role, setRole] = useState<RoleSlug | "">(defaultRole ?? "");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const statusRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onSelect = (e: Event) => {
      const slug = (e as CustomEvent<RoleSlug>).detail;
      if (ROLES.some((r) => r.slug === slug)) setRole(slug);
    };
    window.addEventListener(ROLE_EVENT, onSelect);
    return () => window.removeEventListener(ROLE_EVENT, onSelect);
  }, []);

  useEffect(() => {
    if (status === "sent" || status === "error") statusRef.current?.focus();
  }, [status]);

  if (!CAREERS_HUBSPOT_FORM_ID && !USE_AGENT_FORMS) {
    return (
      <div className="bg-white border border-gray-200 p-6 sm:p-8">
        <p className="text-base text-gray-700 leading-relaxed">
          To apply, email your resume to{" "}
          <a href={`mailto:${CAREERS_EMAIL}`} className="font-semibold text-[#0F6F7C] hover:underline">
            {CAREERS_EMAIL}
          </a>{" "}
          and tell us which role you are applying for.
        </p>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    if (data.get("website")) return; // honeypot: only bots fill it in

    if (USE_AGENT_FORMS) {
      // Agent platform Worker (Brevo). Same visible fields, sent as JSON; no file upload.
      const text = (name: string) => String(data.get(name) ?? "").trim();
      const payload: Record<string, string | string[] | boolean> = {
        firstname: text("firstname"),
        lastname: text("lastname"),
        email: text("email"),
        phone: text("phone"),
        careers_role: text("careers_role"),
        careers_format: text("careers_format"),
        careers_locations: data.getAll("careers_locations").map(String),
        careers_availability: text("careers_availability"),
        careers_work_authorization: data.get("careers_work_authorization") !== null,
        careers_vsc: data.get("careers_vsc") !== null,
        company_website: String(data.get("company_website") ?? ""),
      };
      if (text("careers_resume_link")) payload.careers_resume_link = text("careers_resume_link");
      if (text("careers_message")) payload.careers_message = text("careers_message");

      setStatus("sending");
      setError("");
      try {
        const res = await fetch(agentFormEndpoint("careers"), {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(payload),
        });
        const body = (await res.json().catch(() => null)) as { ok?: boolean; errors?: unknown } | null;
        if (body?.ok !== true) {
          const errs = body?.errors && typeof body.errors === "object" ? Object.values(body.errors as Record<string, unknown>).map(String) : [];
          throw new Error(errs.join(" ") || "The application could not be sent.");
        }
        form.reset();
        setStatus("sent");
      } catch (err) {
        setError(err instanceof Error && !(err instanceof TypeError) ? err.message : "The application could not be sent.");
        setStatus("error");
      }
      return;
    }

    // HubSpot contact properties (created in the CODEship portal). Multiple
    // checkbox values are joined with ";", single checkboxes send "true".
    const fields: { objectTypeId: string; name: string; value: string }[] = [];
    const names = ["firstname", "lastname", "email", "phone", "careers_role", "careers_format", "careers_locations", "careers_availability", "careers_resume_link", "careers_message", "careers_work_authorization", "careers_vsc"];
    for (const name of names) {
      const values = data.getAll(name).map(String).filter(Boolean);
      if (!values.length) continue;
      let value = values.join(";");
      if (name === "careers_role") value = ROLES.find((r) => r.slug === value)?.title ?? value;
      if (name === "careers_work_authorization" || name === "careers_vsc") value = "true";
      fields.push({ objectTypeId: "0-1", name, value });
    }

    setStatus("sending");
    setError("");
    try {
      const res = await fetch(
        `https://api.hsforms.com/submissions/v3/integration/submit/${HUBSPOT_PORTAL_ID}/${CAREERS_HUBSPOT_FORM_ID}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fields,
            context: { pageUri: window.location.href, pageName: document.title },
          }),
        },
      );
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        const message = body?.errors?.map((x: { message: string }) => x.message).join(" ") || body?.message;
        throw new Error(message || "The application could not be sent.");
      }
      form.reset();
      setStatus("sent");
    } catch (err) {
      setError(err instanceof Error ? err.message : "The application could not be sent.");
      setStatus("error");
    }
  }

  if (status === "sent") {
    return (
      <div ref={statusRef} tabIndex={-1} role="status" className="bg-white border-l-4 border-[#138A9A] p-6 sm:p-8 outline-none">
        <h3 className="font-display text-2xl font-extrabold text-[#001532]">Application received</h3>
        <p className="text-base text-gray-700 mt-3 leading-relaxed">
          Thank you for applying to CODEship Academy. If you have not sent a resume link, email your resume to{" "}
          <a href={`mailto:${CAREERS_EMAIL}`} className="font-semibold text-[#0F6F7C] hover:underline">
            {CAREERS_EMAIL}
          </a>
          .
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-gray-200 p-6 sm:p-8 space-y-6">
      {/* Honeypot: hidden from people, filled in by bots. */}
      <input type="text" name={USE_AGENT_FORMS ? "company_website" : "website"} tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div>
          <label htmlFor="app-first" className={labelClass}>First name</label>
          <input id="app-first" name="firstname" type="text" autoComplete="given-name" required className={inputClass} />
        </div>
        <div>
          <label htmlFor="app-last" className={labelClass}>Last name</label>
          <input id="app-last" name="lastname" type="text" autoComplete="family-name" required className={inputClass} />
        </div>
        <div>
          <label htmlFor="app-email" className={labelClass}>Email</label>
          <input id="app-email" name="email" type="email" autoComplete="email" required className={inputClass} />
        </div>
        <div>
          <label htmlFor="app-phone" className={labelClass}>Phone</label>
          <input id="app-phone" name="phone" type="tel" autoComplete="tel" required className={inputClass} />
        </div>
      </div>

      <div>
        <label htmlFor="app-role" className={labelClass}>Role</label>
        <select
          id="app-role"
          name="careers_role"
          required
          value={role}
          onChange={(e) => setRole(e.target.value as RoleSlug)}
          className={inputClass}
        >
          <option value="" disabled>Select a role</option>
          {ROLES.map((r) => (
            <option key={r.slug} value={r.slug}>{r.title}</option>
          ))}
        </select>
      </div>

      <fieldset>
        <legend className={labelClass}>Online or in person</legend>
        <div className="flex flex-wrap gap-x-6 gap-y-3">
          {FORMATS.map((f) => (
            <label key={f.value} className="flex items-center gap-2.5 text-base text-gray-800 cursor-pointer">
              <input type="radio" name="careers_format" value={f.value} required className="h-5 w-5 accent-[#0F6F7C]" />
              {f.label}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className={labelClass}>Preferred locations</legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {CAREER_AREAS.map((area) => (
            <label key={area} className="flex items-center gap-2.5 text-base text-gray-800 cursor-pointer">
              <input type="checkbox" name="careers_locations" value={area} className="h-5 w-5 accent-[#0F6F7C]" />
              {area}
            </label>
          ))}
        </div>
        <p className={hintClass}>Select every area you can travel to.</p>
      </fieldset>

      <div>
        <label htmlFor="app-availability" className={labelClass}>Availability</label>
        <textarea
          id="app-availability"
          name="careers_availability"
          rows={3}
          required
          placeholder="Days and times you are available"
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="app-resume" className={labelClass}>Resume link</label>
        <input
          id="app-resume"
          name="careers_resume_link"
          type="url"
          inputMode="url"
          placeholder="https://"
          className={inputClass}
        />
        <p className={hintClass}>
          A link to your resume (for example Google Drive, Dropbox or LinkedIn). You can also email it to{" "}
          <a href={`mailto:${CAREERS_EMAIL}`} className="font-semibold text-[#0F6F7C] hover:underline">
            {CAREERS_EMAIL}
          </a>
          .
        </p>
      </div>

      <div>
        <label htmlFor="app-message" className={labelClass}>Message</label>
        <textarea
          id="app-message"
          name="careers_message"
          rows={4}
          placeholder="A short note about your background and why you are applying"
          className={inputClass}
        />
      </div>

      <fieldset className="space-y-3">
        <legend className={labelClass}>Confirm</legend>
        {CONFIRMATIONS.map((c) => (
          <label key={c.name} className="flex items-start gap-3 text-base text-gray-800 cursor-pointer">
            <input type="checkbox" name={c.name} value={c.text} required className="h-5 w-5 mt-0.5 shrink-0 accent-[#0F6F7C]" />
            <span>{c.text}</span>
          </label>
        ))}
      </fieldset>

      {status === "error" && (
        <div ref={statusRef} tabIndex={-1} role="alert" className="border-l-4 border-red-600 bg-red-50 p-4 text-base text-red-800 outline-none">
          {error} Please try again, or email your application to{" "}
          <a href={`mailto:${CAREERS_EMAIL}`} className="font-semibold underline">{CAREERS_EMAIL}</a>.
        </div>
      )}

      <button
        type="submit"
        disabled={status === "sending"}
        className="w-full sm:w-auto inline-flex items-center justify-center px-8 py-3.5 text-lg font-bold bg-[#F4D734] text-[#001532] hover:bg-[#E6C51E] transition-colors disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#001532]"
      >
        {status === "sending" ? "Sending…" : "Submit application"}
      </button>
    </form>
  );
}
