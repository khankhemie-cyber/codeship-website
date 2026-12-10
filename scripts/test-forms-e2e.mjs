// CODEship's own website forms (agent platform Worker, behind NEXT_PUBLIC_USE_AGENT_FORMS).
// Submits each of the six forms in Chromium with the Worker mocked, and checks the JSON
// payload keys, the thank-you state, field errors, the network fallback and the honeypot.
//   npm run test:forms:e2e                         (starts `next dev` itself with the flag on)
//   BASE_URL=http://localhost:3000 npm run test:forms:e2e
//     (BASE_URL must be built or run with NEXT_PUBLIC_USE_AGENT_FORMS=true,
//      NEXT_PUBLIC_AGENT_FORMS_URL=https://agent-forms.test and NEXT_PUBLIC_FORMS_PREVIEW=true)
// Needs Chromium for Playwright (`npx playwright-core install chromium`, or CHROMIUM_PATH).
import { spawn } from "node:child_process";
import { chromium } from "playwright-core";

const WORKER = "https://agent-forms.test";

let failed = 0, passed = 0;
async function test(name, fn) {
  try { await fn(); passed++; console.log(`ok    ${name}`); }
  catch (e) { failed++; console.log(`FAIL  ${name}\n      ${e.message.split("\n")[0]}`); }
}
const assert = (c, m) => { if (!c) throw new Error(m); };
const sameKeys = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());

const CONSENT = "Yes, CODEship Academy may email me class dates and news. I can unsubscribe at any time.";

// Where each form lives with the flag on, and a full set of values for it.
const FORMS = [
  {
    type: "family", path: "/waitlist/",
    values: { parent_name: "Pat Parent", email: "pat@example.com", child_grade: "4", child_age: "9", program_interest: "developers", format: "online", message: "Hello", consent_updates: true },
  },
  {
    type: "school", path: "/schools/",
    values: { name: "Sam Teacher", role: "Principal", school_name: "Maple PS", board: "DDSB", email: "sam@example.com", message: "Hello", consent_updates: true },
  },
  {
    type: "clinic", path: "/partners/aba-clinics/",
    values: { name: "Cam Clinician", role: "Clinical director", organization: "Bright Clinic", province: "Ontario", email: "cam@example.com", message: "Hello", consent_updates: false },
  },
  {
    type: "partner", path: "/forms-preview/",
    values: { name: "Lee Librarian", organization: "Oshawa Library", partner_type: "library", email: "lee@example.com", message: "Hello", consent_updates: true },
  },
  {
    type: "franchise", path: "/franchise/",
    values: { name: "Fran Owner", email: "fran@example.com", region: "Calgary", message: "Hello" },
  },
  {
    type: "international", path: "/register/?country=guyana",
    values: { parent_name: "Gail Parent", email: "gail@example.com", country: "guyana", child_age: "10", program_interest: "builders", message: "Hello", consent_updates: true },
  },
  {
    type: "contact", path: "/contact/",
    values: { name: "Cory Contact", email: "cory@example.com", message: "Hello", consent_updates: true },
  },
];

let server = null;
let base = process.env.BASE_URL;
if (!base) {
  const port = 3129;
  base = `http://localhost:${port}`;
  server = spawn("npx", ["next", "dev", "-p", String(port)], {
    stdio: "ignore",
    detached: true,
    env: {
      ...process.env,
      NEXT_PUBLIC_USE_AGENT_FORMS: "true",
      NEXT_PUBLIC_AGENT_FORMS_URL: WORKER,
      NEXT_PUBLIC_FORMS_PREVIEW: "true",
      NEXT_TELEMETRY_DISABLED: "1",
    },
  });
  for (let i = 0; ; i++) {
    try { if ((await fetch(base + "/contact/")).status < 500) break; } catch {}
    if (i > 360) throw new Error("next dev did not come up");
    await new Promise((r) => setTimeout(r, 500));
  }
}
base = base.replace(/\/$/, "");
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});

const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type, accept", "access-control-allow-methods": "POST, OPTIONS" };

/** Open a page with the Worker mocked. `reply(body)` returns {status, json} or "abort". */
async function open(path, type, reply) {
  const context = await browser.newContext();
  const requests = [];
  await context.route(`${WORKER}/**`, async (route) => {
    const req = route.request();
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
    const body = JSON.parse(req.postData() || "null");
    requests.push({ url: req.url(), method: req.method(), headers: req.headers(), body });
    const r = reply(body);
    if (r === "abort") return route.abort("failed");
    return route.fulfill({ status: r.status ?? 200, headers: CORS, contentType: "application/json", body: JSON.stringify(r.json) });
  });
  const page = await context.newPage();
  await page.goto(base + path, { waitUntil: "networkidle", timeout: 120000 });
  const form = page.locator(`form[data-agent-form="${type}"]`);
  await form.waitFor({ timeout: 30000 });
  return { context, page, form, requests };
}

async function fill(form, values) {
  for (const [name, value] of Object.entries(values)) {
    const el = form.locator(`[name="${name}"]`);
    const tag = await el.evaluate((n) => n.tagName.toLowerCase() + ":" + (n.getAttribute("type") || ""));
    if (tag.startsWith("select")) await el.selectOption(String(value));
    else if (tag === "input:checkbox") { if (value) await el.check(); }
    else if (value !== "") await el.fill(String(value));
  }
}

for (const spec of FORMS) {
  await test(`${spec.type} on ${spec.path}: honeypot, consent default, no phone, no em dash`, async () => {
    const { context, form } = await open(spec.path, spec.type, () => ({ json: { ok: true } }));
    const hp = form.locator('input[name="company_website"]');
    assert((await hp.count()) === 1, "honeypot missing");
    assert((await hp.inputValue()) === "", "honeypot not empty");
    assert((await hp.getAttribute("tabindex")) === "-1", "honeypot tabindex");
    assert((await hp.getAttribute("autocomplete")) === "off", "honeypot autocomplete");
    const box = await hp.boundingBox();
    assert(!box || box.x + box.width < 0, "honeypot visible on screen");
    assert((await form.locator('input[type="tel"], [name*="phone"]').count()) === 0, "phone field present");
    const text = await form.innerText();
    assert(!text.includes("—"), "em dash in form copy");
    assert(!/\(\d{3}\)\s?\d{3}-\d{4}/.test(text), "phone number in form copy");
    if ("consent_updates" in spec.values) {
      const c = form.locator('input[name="consent_updates"]');
      assert(!(await c.isChecked()), "consent checked by default");
      assert(text.includes(CONSENT), "CASL wording missing");
    } else {
      assert((await form.locator('input[name="consent_updates"]').count()) === 0, "unexpected consent box");
    }
    await context.close();
  });

  await test(`${spec.type}: empty submit shows inline errors and sends nothing`, async () => {
    const { context, page, form, requests } = await open(spec.path, spec.type, () => ({ json: { ok: true } }));
    await form.getByRole("button", { name: "Send" }).click();
    await page.waitForTimeout(300);
    assert(requests.length === 0, "request sent with empty form");
    const invalid = await form.locator('[aria-invalid="true"]').count();
    assert(invalid > 0, "no field marked invalid");
    const focused = await page.evaluate(() => document.activeElement?.getAttribute("aria-invalid"));
    assert(focused === "true", "focus not moved to first invalid field");
    await context.close();
  });

  await test(`${spec.type}: full submit posts the contract JSON and shows the thank-you`, async () => {
    const { context, page, form, requests } = await open(spec.path, spec.type, () => ({ json: { ok: true } }));
    await fill(form, spec.values);
    await form.getByRole("button", { name: "Send" }).click();
    await page.getByText("Thanks. We'll reply by email.").waitFor({ timeout: 10000 });
    assert(requests.length === 1, `expected 1 request, got ${requests.length}`);
    const r = requests[0];
    assert(r.method === "POST", "not POST");
    assert(r.url === `${WORKER}/api/forms/${spec.type}`, `wrong URL ${r.url}`);
    assert((r.headers["content-type"] || "").includes("application/json"), "not JSON");
    const expected = [...Object.keys(spec.values), "company_website"];
    assert(sameKeys(Object.keys(r.body), expected), `keys ${Object.keys(r.body).join(",")} != ${expected.join(",")}`);
    for (const [k, v] of Object.entries(spec.values)) assert(r.body[k] === v, `${k}: ${JSON.stringify(r.body[k])} != ${JSON.stringify(v)}`);
    assert(r.body.company_website === "", "honeypot sent non-empty");
    await context.close();
  });
}

await test("family: optional fields left blank are left out of the payload", async () => {
  const { context, page, form, requests } = await open("/waitlist/", "family", () => ({ json: { ok: true } }));
  await fill(form, { parent_name: "Pat", email: "pat@example.com", child_grade: "K" });
  await form.getByRole("button", { name: "Send" }).click();
  await page.getByText("Thanks. We'll reply by email.").waitFor({ timeout: 10000 });
  const keys = Object.keys(requests[0].body);
  assert(sameKeys(keys, ["parent_name", "email", "child_grade", "consent_updates", "company_website"]), `keys ${keys.join(",")}`);
  assert(requests[0].body.consent_updates === false, "consent not false");
  await context.close();
});

await test("contact: {ok:false, errors} shows the server's field error", async () => {
  const { context, page, form } = await open("/contact/", "contact", () => ({ status: 400, json: { ok: false, errors: { email: "That email address bounced." } } }));
  await fill(form, { name: "Cory", email: "cory@example.com", message: "Hi" });
  await form.getByRole("button", { name: "Send" }).click();
  await form.getByText("That email address bounced.").waitFor({ timeout: 10000 });
  assert((await form.locator('[name="email"]').getAttribute("aria-invalid")) === "true", "email not marked invalid");
  assert((await page.getByText("Thanks. We'll reply by email.").count()) === 0, "thank-you shown on error");
  await context.close();
});

await test("school: network failure tells them to email admin@codeshipacademy.com", async () => {
  const { context, form } = await open("/schools/", "school", () => "abort");
  await fill(form, FORMS[1].values);
  await form.getByRole("button", { name: "Send" }).click();
  const status = form.locator('[role="status"]');
  await status.getByText("admin@codeshipacademy.com").waitFor({ timeout: 10000 });
  assert((await status.getAttribute("aria-live")) === "polite", "status not aria-live");
  assert((await status.locator('a[href="mailto:admin@codeshipacademy.com"]').count()) === 1, "mailto link missing");
  await context.close();
});

await test("international: /register?country=trinidad-tobago preselects Trinidad and sends only required keys when optionals are blank", async () => {
  const { context, page, form, requests } = await open("/register/?country=trinidad-tobago", "international", () => ({ json: { ok: true } }));
  assert((await form.locator('[name="country"]').inputValue()) === "trinidad", "country not preselected");
  await fill(form, { parent_name: "Tia", email: "tia@example.com", child_age: "8" });
  await form.getByRole("button", { name: "Send" }).click();
  await page.getByText("Thanks. We'll reply by email.").waitFor({ timeout: 10000 });
  const r = requests[0];
  assert(r.url === `${WORKER}/api/forms/international`, `wrong URL ${r.url}`);
  assert(sameKeys(Object.keys(r.body), ["parent_name", "email", "country", "child_age", "consent_updates", "company_website"]), `keys ${Object.keys(r.body).join(",")}`);
  assert(r.body.country === "trinidad" && r.body.consent_updates === false, "values");
  await context.close();
});

/** Careers form: same visible fields as before, posted as JSON to /api/forms/careers. */
async function openCareers(reply) {
  const context = await browser.newContext();
  const requests = [];
  await context.route(`${WORKER}/**`, async (route) => {
    const req = route.request();
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: CORS });
    requests.push({ url: req.url(), headers: req.headers(), body: JSON.parse(req.postData() || "null") });
    const r = reply();
    if (r === "abort") return route.abort("failed");
    return route.fulfill({ status: r.status ?? 200, headers: CORS, contentType: "application/json", body: JSON.stringify(r.json) });
  });
  const page = await context.newPage();
  await page.goto(base + "/careers/senior-instructor/", { waitUntil: "networkidle", timeout: 120000 });
  const form = page.locator("form").filter({ has: page.locator('[name="careers_role"]') });
  await form.waitFor({ timeout: 30000 });
  return { context, page, form, requests };
}
async function fillCareers(page, form, { optional = true } = {}) {
  await form.locator('[name="firstname"]').fill("Ada");
  await form.locator('[name="lastname"]').fill("Lovelace");
  await form.locator('[name="email"]').fill("ada@example.com");
  await form.locator('[name="phone"]').fill("555-0100");
  await form.locator('[name="careers_format"][value="Both"]').check();
  await form.locator('[name="careers_locations"][value="Markham"]').check();
  await form.locator('[name="careers_locations"][value="Vaughan"]').check();
  await form.locator('[name="careers_availability"]').fill("Saturdays");
  if (optional) {
    await form.locator('[name="careers_resume_link"]').fill("https://example.com/cv");
    await form.locator('[name="careers_message"]').fill("Hello");
  }
  await form.locator('[name="careers_work_authorization"]').check();
  await form.locator('[name="careers_vsc"]').check();
}

await test("careers: posts JSON to /api/forms/careers with the existing field names, honeypot empty", async () => {
  const { context, page, form, requests } = await openCareers(() => ({ json: { ok: true } }));
  const hp = form.locator('input[name="company_website"]');
  assert((await hp.count()) === 1 && (await hp.inputValue()) === "", "honeypot missing or filled");
  assert((await form.locator('input[type="file"]').count()) === 0, "unexpected file upload");
  await fillCareers(page, form);
  await form.getByRole("button", { name: "Submit application" }).click();
  await page.getByText("Application received").waitFor({ timeout: 10000 });
  assert(requests.length === 1, `expected 1 request, got ${requests.length}`);
  const r = requests[0];
  assert(r.url === `${WORKER}/api/forms/careers`, `wrong URL ${r.url}`);
  assert((r.headers["content-type"] || "").includes("application/json"), "not JSON");
  const expected = ["firstname", "lastname", "email", "phone", "careers_role", "careers_format", "careers_locations", "careers_availability", "careers_resume_link", "careers_message", "careers_work_authorization", "careers_vsc", "company_website"];
  assert(sameKeys(Object.keys(r.body), expected), `keys ${Object.keys(r.body).join(",")}`);
  assert(r.body.careers_role === "senior-instructor", `role ${r.body.careers_role}`);
  assert(JSON.stringify(r.body.careers_locations) === JSON.stringify(["Markham", "Vaughan"]), "locations");
  assert(r.body.careers_work_authorization === true && r.body.careers_vsc === true, "confirmations");
  assert(r.body.company_website === "", "honeypot sent non-empty");
  await context.close();
});

await test("careers: blank optional fields are left out; network failure shows the email fallback", async () => {
  const { context, page, form, requests } = await openCareers(() => "abort");
  await fillCareers(page, form, { optional: false });
  await form.getByRole("button", { name: "Submit application" }).click();
  await form.getByRole("alert").waitFor({ timeout: 10000 });
  assert((await form.getByRole("alert").innerText()).includes("admin@codeshipacademy.com"), "no email fallback");
  const keys = Object.keys(requests[0].body);
  assert(!keys.includes("careers_resume_link") && !keys.includes("careers_message"), `keys ${keys.join(",")}`);
  await context.close();
});

await browser.close();
if (server) { try { process.kill(-server.pid); } catch {} }
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
