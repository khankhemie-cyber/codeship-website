/**
 * CODEship's own website forms (Brevo via the agent platform Worker).
 *
 * While USE_AGENT_FORMS is false the existing HubSpot embeds stay live.
 * Set both at build time (Cloudflare Pages environment variables):
 *   NEXT_PUBLIC_AGENT_FORMS_URL   e.g. https://agents.example.com (no trailing slash)
 *   NEXT_PUBLIC_USE_AGENT_FORMS   "true" to switch the site to the new forms
 */
export const AGENT_FORMS_URL = process.env.NEXT_PUBLIC_AGENT_FORMS_URL ?? "";

export const USE_AGENT_FORMS = process.env.NEXT_PUBLIC_USE_AGENT_FORMS === "true" && AGENT_FORMS_URL !== "";

export type AgentFormType = "family" | "school" | "clinic" | "partner" | "franchise" | "contact" | "international" | "careers";

export function agentFormEndpoint(type: AgentFormType): string {
  return `${AGENT_FORMS_URL.replace(/\/$/, "")}/api/forms/${type}`;
}
