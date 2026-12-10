// Every Engineers Python starter (checker.py S1, sorter.py S2) must run as it
// stands, with no error, on the same Pyodide build the page serves.
//   npm run test:python:starters
import "../blocks/ts-resolve.mjs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadPyodide } from "pyodide";

const { PY_STARTERS } = await import("../../src/components/tools/python/starters.ts");
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
let output = "";
const dec = new TextDecoder();
const write = (b) => { output += dec.decode(b, { stream: true }); return b.length; };
const py = await loadPyodide();
py.setStdout({ write });
py.setStderr({ write });
py.setStdin({ error: true });
py.runPython(fs.readFileSync(path.join(root, "public/py/runner.py"), "utf8"));
const run = py.globals.get("run_student_code");

let failed = 0;
const ok = (c, m) => { if (!c) { failed++; console.log(`FAIL  ${m}`); } };
ok(PY_STARTERS.length === 14, `14 starters (6 checker, 8 sorter), got ${PY_STARTERS.length}`);
ok(new Set(PY_STARTERS.map((s) => s.id)).size === PY_STARTERS.length, "ids are unique");
for (const s of PY_STARTERS) {
  output = "";
  const error = run(s.code) ?? null;
  const before = failed;
  ok(!error, `${s.id} ${s.title}: ${error}`);
  ok(/LEVEL UP/.test(s.code) && /BOSS/.test(s.code) && /CORE/.test(s.code), `${s.id}: has CORE, LEVEL UP and BOSS notes`);
  ok(/made.up|Made.up/i.test(s.code) || s.semester === "S1", `${s.id}: data is marked made up`);
  ok(!/clap/i.test(s.code), `${s.id}: no clap`);
  if (failed === before) console.log(`ok    ${s.id} ${s.title}`);
}
console.log(failed ? `\n${failed} failed` : `\nAll ${PY_STARTERS.length} starters run`);
process.exit(failed ? 1 : 0);
