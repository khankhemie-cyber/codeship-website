"use client";

import AgentForm, { CONSENT_FIELD, type FieldDef } from "./AgentForm";

const FIELDS: FieldDef[] = [
  { name: "name", label: "Name", type: "text", required: true, autoComplete: "name", half: true },
  { name: "role", label: "Role", type: "text", required: true, autoComplete: "organization-title", half: true },
  { name: "school_name", label: "School name", type: "text", required: true, autoComplete: "organization", half: true },
  { name: "board", label: "School board", type: "text", half: true },
  { name: "email", label: "Email", type: "email", required: true, autoComplete: "email" },
  { name: "message", label: "Message", type: "textarea", required: true },
  CONSENT_FIELD,
];

export default function SchoolInquiryForm() {
  return <AgentForm type="school" fields={FIELDS} />;
}
