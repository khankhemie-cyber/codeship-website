"use client";

import AgentForm, { CONSENT_FIELD, type FieldDef } from "./AgentForm";

const FIELDS: FieldDef[] = [
  { name: "name", label: "Name", type: "text", required: true, autoComplete: "name", half: true },
  { name: "email", label: "Email", type: "email", required: true, autoComplete: "email", half: true },
  { name: "message", label: "Message", type: "textarea", required: true },
  CONSENT_FIELD,
];

export default function GeneralContactForm() {
  return <AgentForm type="contact" fields={FIELDS} />;
}
