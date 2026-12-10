"use client";

import AgentForm, { CONSENT_FIELD, type FieldDef } from "./AgentForm";

const FIELDS: FieldDef[] = [
  { name: "name", label: "Name", type: "text", required: true, autoComplete: "name", half: true },
  { name: "organization", label: "Organization", type: "text", required: true, autoComplete: "organization", half: true },
  {
    name: "partner_type",
    label: "Type of partnership",
    type: "select",
    required: true,
    options: [
      { value: "library", label: "Library" },
      { value: "community", label: "Community group" },
      { value: "media", label: "Media" },
      { value: "sponsor", label: "Sponsor" },
      { value: "vendor", label: "Vendor" },
      { value: "other", label: "Other" },
    ],
    half: true,
  },
  { name: "email", label: "Email", type: "email", required: true, autoComplete: "email", half: true },
  { name: "message", label: "Message", type: "textarea", required: true },
  CONSENT_FIELD,
];

export default function PartnerInquiryForm() {
  return <AgentForm type="partner" fields={FIELDS} />;
}
