"use client";

import AgentForm, { type FieldDef } from "./AgentForm";

const FIELDS: FieldDef[] = [
  { name: "name", label: "Name", type: "text", required: true, autoComplete: "name", half: true },
  { name: "email", label: "Email", type: "email", required: true, autoComplete: "email", half: true },
  { name: "region", label: "Region you are interested in", type: "text", required: true },
  { name: "message", label: "Message", type: "textarea", required: true },
];

export default function FranchiseInquiryForm() {
  return <AgentForm type="franchise" fields={FIELDS} />;
}
