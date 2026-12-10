"use client";

import AgentForm, { CONSENT_FIELD, type FieldDef } from "./AgentForm";

const GRADES = [
  { value: "K", label: "Kindergarten" },
  ...Array.from({ length: 8 }, (_, i) => ({ value: String(i + 1), label: `Grade ${i + 1}` })),
  { value: "other", label: "Other" },
];

const FIELDS: FieldDef[] = [
  { name: "parent_name", label: "Parent or guardian name", type: "text", required: true, autoComplete: "name", half: true },
  { name: "email", label: "Email", type: "email", required: true, autoComplete: "email", half: true },
  { name: "child_grade", label: "Child's grade", type: "select", required: true, options: GRADES, half: true },
  { name: "child_age", label: "Child's age", type: "text", half: true },
  {
    name: "program_interest",
    label: "Program",
    type: "select",
    options: [
      { value: "explorers", label: "Explorers" },
      { value: "builders", label: "Builders" },
      { value: "developers", label: "Developers" },
      { value: "engineers", label: "Engineers" },
      { value: "camp", label: "Camp" },
      { value: "unsure", label: "Not sure yet" },
    ],
    half: true,
  },
  {
    name: "format",
    label: "Online or in person",
    type: "select",
    options: [
      { value: "in_person", label: "In person" },
      { value: "online", label: "Online" },
      { value: "unsure", label: "Not sure yet" },
    ],
    half: true,
  },
  { name: "message", label: "Message", type: "textarea" },
  CONSENT_FIELD,
];

export default function FamilyInquiryForm() {
  return <AgentForm type="family" fields={FIELDS} />;
}
