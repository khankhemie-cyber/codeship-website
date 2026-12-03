// Copies the Motion Lab runtime from node_modules into public/motion-lab/vendor/
// so the camera games load the 3D engine and body tracking from our own origin
// (no third-party CDN, and a school filter that blocks CDNs can't break class).
// Folder names carry versions, so they can be cached forever. Output is gitignored.
// Runs before `dev` and `build`.
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const nm = (...p) => path.join(root, "node_modules", ...p);
const version = (pkg) => JSON.parse(fs.readFileSync(nm(pkg, "package.json"), "utf8")).version;
const vendor = path.join(root, "public", "motion-lab", "vendor");

const three = `three-${version("three")}`;
const mp = `mediapipe-${version("@mediapipe/tasks-vision")}`;
fs.mkdirSync(vendor, { recursive: true });
for (const entry of fs.readdirSync(vendor)) {
  if (entry !== three && entry !== mp) fs.rmSync(path.join(vendor, entry), { recursive: true, force: true });
}

// three: the core module plus the add-on folders the games import.
const threeDest = path.join(vendor, three);
fs.mkdirSync(path.join(threeDest, "build"), { recursive: true });
for (const f of ["three.module.js", "three.core.js"]) {
  if (fs.existsSync(nm("three", "build", f))) fs.copyFileSync(nm("three", "build", f), path.join(threeDest, "build", f));
}
for (const dir of ["postprocessing", "shaders", "geometries", "environments", "utils"]) {
  fs.cpSync(nm("three", "examples", "jsm", dir), path.join(threeDest, "examples", "jsm", dir), { recursive: true });
}

// MediaPipe Tasks Vision: the ES module and the non-module wasm build only.
const mpDest = path.join(vendor, mp);
fs.mkdirSync(path.join(mpDest, "wasm"), { recursive: true });
fs.copyFileSync(nm("@mediapipe/tasks-vision", "vision_bundle.mjs"), path.join(mpDest, "vision_bundle.mjs"));
for (const f of ["vision_wasm_internal.js", "vision_wasm_internal.wasm"]) {
  fs.copyFileSync(nm("@mediapipe/tasks-vision", "wasm", f), path.join(mpDest, "wasm", f));
}
fs.writeFileSync(path.join(vendor, "versions.json"), JSON.stringify({ three, mediapipe: mp }) + "\n");
console.log(`Motion Lab runtime copied: ${three}, ${mp}`);
