import { getRequestContext } from "@cloudflare/next-on-pages";

/** Reads a static file from Pages' assets (or this server under `next start`). */
export async function fetchAsset(path: string, requestUrl: string) {
  const url = new URL(path, requestUrl);
  try {
    const assets = (getRequestContext().env as { ASSETS?: { fetch: typeof fetch } }).ASSETS;
    if (assets) return assets.fetch(url);
  } catch {
    // not running on Cloudflare
  }
  return fetch(url);
}
