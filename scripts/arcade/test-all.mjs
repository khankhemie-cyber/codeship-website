// Ship It! Arcade (Focus Lab, Snack Detective, Fact or Fake Feed, Budget Quest,
// Style Station): every level, free and class, is won by its reference solution
// at full stars, every "fix the bug" level opens broken, and the titles-only
// catalog matches the real levels. No browser.   npm run test:arcade
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const dir = fileURLToPath(new URL(".", import.meta.url));
const files = readdirSync(dir).filter((f) => /^test-(?!all).+\.mjs$/.test(f)).sort();
let failed = 0;
for (const f of files) {
  console.log(`\n=== ${f}`);
  const r = spawnSync(process.execPath, ["--disable-warning=MODULE_TYPELESS_PACKAGE_JSON", dir + f], { stdio: "inherit" });
  if (r.status !== 0) failed++;
}
console.log(failed ? `\n${failed} arcade test file(s) failed` : `\nAll ${files.length} arcade test files passed`);
process.exit(failed ? 1 : 0);
