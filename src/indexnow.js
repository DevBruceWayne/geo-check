/**
 * IndexNow submission helper — zero external dependencies.
 */

export const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";
const KEY_RE = /^[a-zA-Z0-9-]{8,128}$/;

/**
 * Validate inputs and construct a standards-compliant IndexNow payload.
 * @param {{ host: string, key: string, keyLocation?: string, urls: string[] }} opts
 */
export function buildIndexNowPayload({ host, key, keyLocation, urls }) {
  const cleanHost = String(host || "").trim().replace(/^https?:\/\//i, "").replace(/\/+$/, "");
  if (!cleanHost) {
    throw new Error("IndexNow host is required.");
  }
  const cleanKey = String(key || "").trim();
  if (!KEY_RE.test(cleanKey)) {
    throw new Error("IndexNow key must be 8-128 alphanumeric or hyphen characters.");
  }
  const urlList = (Array.isArray(urls) ? urls : [urls])
    .map((u) => String(u || "").trim())
    .filter(Boolean);
  if (urlList.length === 0) {
    throw new Error("At least one URL is required for IndexNow submission.");
  }

  return {
    host: cleanHost,
    key: cleanKey,
    keyLocation: keyLocation || `https://${cleanHost}/${cleanKey}.txt`,
    urlList,
  };
}

/**
 * Submit updated URLs to IndexNow (or return validated payload in dry-run mode).
 * @param {{ host: string, key: string, keyLocation?: string, urls: string[], dryRun?: boolean, fetchImpl?: typeof fetch }} opts
 */
export async function submitIndexNow({
  host,
  key,
  keyLocation,
  urls,
  dryRun = false,
  fetchImpl = fetch,
}) {
  const payload = buildIndexNowPayload({ host, key, keyLocation, urls });
  if (dryRun) {
    return {
      ok: true,
      dryRun: true,
      endpoint: INDEXNOW_ENDPOINT,
      payload,
    };
  }

  const res = await fetchImpl(INDEXNOW_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify(payload),
  });

  return {
    ok: res.status === 200 || res.status === 202,
    dryRun: false,
    status: res.status,
    endpoint: INDEXNOW_ENDPOINT,
    payload,
  };
}
