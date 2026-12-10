"use client";

import AgentForm, { CONSENT_FIELD, type FieldDef } from "./AgentForm";

export type InternationalCountry = "guyana" | "trinidad";

const FIELDS: FieldDef[] = [
  { name: "parent_name", label: "Parent or guardian name", type: "text", required: true, autoComplete: "name", half: true },
  { name: "email", label: "Email", type: "email", required: true, autoComplete: "email", half: true },
  {
    name: "country",
    label: "Country",
    type: "select",
    required: true,
    options: [
      { value: "guyana", label: "Guyana" },
      { value: "trinidad", label: "Trinidad and Tobago" },
    ],
    half: true,
  },
  { name: "child_age", label: "Child's age", type: "text", required: true, half: true },
  {
    name: "program_interest",
    label: "Program",
    type: "select",
    options: [
      { value: "explorers", label: "Explorers" },
      { value: "builders", label: "Builders" },
      { value: "developers", label: "Developers" },
      { value: "engineers", label: "Engineers" },
      { value: "unsure", label: "Not sure yet" },
    ],
  },
  { name: "message", label: "Message", type: "textarea" },
  CONSENT_FIELD,
];

/** Guyana and Trinidad and Tobago registrations (/register?country=...). */
export default function InternationalInquiryForm({ country }: { country?: InternationalCountry }) {
  return <AgentForm type="international" fields={FIELDS} defaults={country ? { country } : {}} />;
}
