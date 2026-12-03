// Encrypts the Motion Lab games so they can sit in this public repo.
//
//   MOTION_LAB_FILE_KEY=<base64, 32 bytes> node scripts/motionlab/encrypt.mjs
//
// Reads  scripts/motionlab/private/<id>.html (gitignored; the source of truth is
//        the private codeship-ops repo, work/rnd/motion-lab/games/)
// Writes public/motion-lab/encrypted/<id>.bin = 12-byte IV + AES-256-GCM ciphertext/tag,
// with "motionlab:<id>" as additional data so files cannot be swapped between games.
// /api/motion-lab/game decrypts with the same key (a Cloudflare Pages env var)
// after the instructor check, so the plain game is never public.
import { createCipheriv, randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const key = Buffer.from(process.env.MOTION_LAB_FILE_KEY ?? "", "base64");
if (key.length !== 32) {
  console.error("Set MOTION_LAB_FILE_KEY to the same base64 32-byte key the site uses.");
  process.exit(1);
}
const outDir = join(here, "../../public/motion-lab/encrypted");
mkdirSync(outDir, { recursive: true });
for (const file of readdirSync(join(here, "private")).filter((f) => f.endsWith(".html"))) {
  const id = file.replace(/\.html$/, "");
  const html = readFileSync(join(here, "private", file));
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(`motionlab:${id}`));
  const body = Buffer.concat([cipher.update(html), cipher.final(), cipher.getAuthTag()]);
  writeFileSync(join(outDir, `${id}.bin`), Buffer.concat([iv, body]));
  console.log(`${id}: ${html.length} bytes encrypted`);
}
