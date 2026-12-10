"use client";

import { useId, useState, type FormEvent } from "react";
import { agentFormEndpoint, type AgentFormType } from "@/config/forms";
import { trackEvent } from "@/lib/analytics";

export interface Option {
  value: string;
  label: string;
}

export interface FieldDef {
  /** JSON key sent to the Worker. */
  name: string;
  label: string;
  type: "text" | "email" | "select" | "textarea" | "checkbox";
  required?: boolean;
  options?: Option[];
  autoComplete?: string;
  hint?: string;
  /** Lay out two short fields side by side on wider screens. */
  half?: boolean;
}

export const CONSENT_FIELD: FieldDef = {
  name: "consent_updates",
  type: "checkbox",
  label: "Yes, CODEship Academy may email me class dates and news. I can unsubscribe at any time.",
};

const CONTACT_EMAIL = "admin@codeshipacademy.com";
const HONEYPOT = "company_website";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const inputBase =
  "w-full px-4 py-3 text-base text-[#001532] bg-white border-2 outline-none focus:border-[#138A9A] transition-colors";
const labelClass = "block text-sm font-bold text-[#001532] mb-2";
const hintClass = "text-sm text-gray-600 mt-1.5";
const errorClass = "text-sm font-semibold text-red-700 mt-1.5";

type Status = "idle" | "sending" | "sent" | "failed";
type Errors = Record<string, string>;

interface Props {
  type: AgentFormType;
  fields: FieldDef[];
  submitLabel?: string;
  /** Starting values by field name, e.g. the country a page is for. */
  defaults?: Record<string, string>;
}

function normalizeErrors(raw: unknown): Errors {
  const out: Errors = {};
  if (Array.isArray(raw)) {
    for (const e of raw) {
      if (e && typeof e === "object" && "field" in e && "message" in e) out[String(e.field)] = String(e.message);
    }
  } else if (raw && typeof raw === "object") {
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      out[k] = Array.isArray(v) ? v.map(String).join(" ") : String(v);
    }
  }
  return out;
}

export default function AgentForm({ type, fields, submitLabel = "Send", defaults = {} }: Props) {
  const uid = useId().replace(/:/g, "");
  const [status, setStatus] = useState<Status>("idle");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");

  const idFor = (name: string) => `${type}-${uid}-${name}`;

  function validate(data: FormData): Errors {
    const errs: Errors = {};
    for (const f of fields) {
      if (f.type === "checkbox") continue;
      const value = String(data.get(f.name) ?? "").trim();
      if (f.required && !value) errs[f.name] = f.type === "select" ? "Please choose an option." : "This field is required.";
      else if (f.type === "email" && value && !EMAIL_RE.test(value)) errs[f.name] = "Please enter a valid email address.";
    }
    return errs;
  }

  function focusFirstError(errs: Errors) {
    const first = fields.find((f) => errs[f.name]);
    if (first) document.getElementById(idFor(first.name))?.focus();
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === "sending") return;
    const data = new FormData(e.currentTarget);
    setFormError("");

    const errs = validate(data);
    setErrors(errs);
    if (Object.keys(errs).length) {
      setFormError("Please fix the fields marked below.");
      focusFirstError(errs);
      return;
    }

    const payload: Record<string, string | boolean> = {};
    for (const f of fields) {
      if (f.type === "checkbox") {
        payload[f.name] = data.get(f.name) === "on";
        continue;
      }
      const value = String(data.get(f.name) ?? "").trim();
      // Optional fields left blank are left out, so the Worker never sees an empty enum value.
      if (value || f.required) payload[f.name] = value;
    }
    payload[HONEYPOT] = String(data.get(HONEYPOT) ?? "");

    setStatus("sending");
    try {
      const res = await fetch(agentFormEndpoint(type), {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      });
      let body: { ok?: boolean; errors?: unknown } | null = null;
      try {
        body = await res.json();
      } catch {
        body = null;
      }
      if (body?.ok === true) {
        setStatus("sent");
        trackEvent("generate_lead", { form_id: `agent-${type}`, page_path: window.location.pathname }, "Lead");
        return;
      }
      if (body && body.ok === false) {
        const serverErrs = normalizeErrors(body.errors);
        const known = Object.fromEntries(Object.entries(serverErrs).filter(([k]) => fields.some((f) => f.name === k)));
        setErrors(known);
        setStatus("idle");
        if (Object.keys(known).length) {
          setFormError("Please fix the fields marked below.");
          focusFirstError(known);
        } else {
          setFormError(serverErrs._form || serverErrs.form || "");
          setStatus(serverErrs._form || serverErrs.form ? "idle" : "failed");
        }
        return;
      }
      setStatus("failed");
    } catch {
      setStatus("failed");
    }
  }

  if (status === "sent") {
    return (
      <div role="status" aria-live="polite" className="bg-white border-l-4 border-[#138A9A] p-6 sm:p-8">
        <p className="font-display text-2xl font-extrabold text-[#001532]">Thanks. We&apos;ll reply by email.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6" data-agent-form={type}>
      <p className="text-sm text-gray-600">
        Fields marked <span aria-hidden="true" className="text-red-700">*</span>
        <span className="sr-only">with an asterisk</span> are required.
      </p>

      {/* Honeypot: hidden from people and screen readers, filled in by bots. Must stay empty. */}
      <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
        <label htmlFor={idFor(HONEYPOT)}>Company website</label>
        <input id={idFor(HONEYPOT)} type="text" name={HONEYPOT} tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        {fields.map((f) => {
          const id = idFor(f.name);
          const err = errors[f.name];
          const describedBy = [f.hint ? `${id}-hint` : "", err ? `${id}-error` : ""].filter(Boolean).join(" ") || undefined;
          const span = f.half ? "" : "sm:col-span-2";

          if (f.type === "checkbox") {
            return (
              <div key={f.name} className={span}>
                <label htmlFor={id} className="flex items-start gap-3 text-base text-gray-800 cursor-pointer">
                  <input
                    id={id}
                    name={f.name}
                    type="checkbox"
                    defaultChecked={false}
                    aria-describedby={describedBy}
                    className="mt-1 h-5 w-5 shrink-0 accent-[#0F6F7C]"
                  />
                  <span>{f.label}</span>
                </label>
                {err && <p id={`${id}-error`} className={errorClass}>{err}</p>}
              </div>
            );
          }

          const common = {
            id,
            name: f.name,
            required: f.required,
            "aria-required": f.required || undefined,
            "aria-invalid": err ? true : undefined,
            "aria-describedby": describedBy,
            autoComplete: f.autoComplete,
            className: `${inputBase} ${err ? "border-red-700" : "border-gray-300"}`,
          } as const;

          return (
            <div key={f.name} className={span}>
              <label htmlFor={id} className={labelClass}>
                {f.label}
                {f.required ? (
                  <span aria-hidden="true" className="text-red-700"> *</span>
                ) : (
                  <span className="font-normal text-gray-600"> (optional)</span>
                )}
              </label>
              {f.type === "select" ? (
                <select {...common} defaultValue={defaults[f.name] ?? ""}>
                  <option value="">{f.required ? "Select one" : "No preference"}</option>
                  {f.options?.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              ) : f.type === "textarea" ? (
                <textarea {...common} rows={5} defaultValue={defaults[f.name]} />
              ) : (
                <input {...common} type={f.type} inputMode={f.type === "email" ? "email" : undefined} defaultValue={defaults[f.name]} />
              )}
              {f.hint && <p id={`${id}-hint`} className={hintClass}>{f.hint}</p>}
              {err && <p id={`${id}-error`} className={errorClass}>{err}</p>}
            </div>
          );
        })}
      </div>

      <div role="status" aria-live="polite" className="min-h-[1.5rem]">
        {status === "sending" && <p className="text-base text-gray-700">Sending...</p>}
        {status === "failed" && (
          <p className="text-base font-semibold text-red-700">
            We could not send your message. Please email us at{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="text-[#0F6F7C] underline underline-offset-2">
              {CONTACT_EMAIL}
            </a>
            .
          </p>
        )}
        {status === "idle" && formError && <p className="text-base font-semibold text-red-700">{formError}</p>}
      </div>

      <button
        type="submit"
        disabled={status === "sending"}
        className="w-full sm:w-auto bg-[#001532] text-white font-bold px-8 py-3 hover:bg-[#2a3052] focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-[#F4D734] disabled:opacity-60 transition-colors"
      >
        {status === "sending" ? "Sending..." : submitLabel}
      </button>
    </form>
  );
}
