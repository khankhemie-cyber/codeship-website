"use client";

import AgentForm, { CONSENT_FIELD, type FieldDef } from "./AgentForm";

const PROVINCES = [
  "Alberta",
  "British Columbia",
  "Manitoba",
  "New Brunswick",
  "Newfoundland and Labrador",
  "Northwest Territories",
  "Nova Scotia",
  "Nunavut",
  "Ontario",
  "Prince Edward Island",
  "Quebec",
  "Saskatchewan",
  "Yukon",
].map((p) => ({ value: p, label: p }));

const FIELDS: FieldDef[] = [
  { name: "name", label: "Name", type: "text", required: true, autoComplete: "name", half: true },
  { name: "role", label: "Role", type: "text", required: true, autoComplete: "organization-title", half: true },
  { name: "organization", label: "Clinic or organization", type: "text", required: true, autoComplete: "organization", half: true },
  { name: "province", label: "Province or territory", type: "select", required: true, options: PROVINCES, half: true },
  { name: "email", label: "Email", type: "email", required: true, autoComplete: "email" },
  { name: "message", label: "Message", type: "textarea", required: true },
  CONSENT_FIELD,
];

export default function ClinicInquiryForm() {
  return <AgentForm type="clinic" fields={FIELDS} />;
}
