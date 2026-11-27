#!/usr/bin/env node
/**
 * Purge the Cloudflare cache for the site's zone. Run this AFTER a deploy is live
 * (Dokploy post-deploy command, or the "Purge Cloudflare cache" GitHub workflow).
 *
 * Env (never hardcode these):
 *   CF_ZONE_ID    Cloudflare zone id
 *   CF_API_TOKEN  API token with "Zone > Cache Purge > Purge" on that zone
 *   CF_PURGE_URLS Optional, comma-separated absolute URLs. If set, only those URLs are purged
 *                 instead of everything (Cloudflare accepts max 30 URLs per call).
 */
const zoneId = process.env.CF_ZONE_ID;
const token = process.env.CF_API_TOKEN;

if (!zoneId || !token) {
  console.error("Missing CF_ZONE_ID or CF_API_TOKEN – skipping Cloudflare purge.");
  process.exit(1);
}

const urls = (process.env.CF_PURGE_URLS || "")
  .split(",")
  .map((u) => u.trim())
  .filter(Boolean);
const body = urls.length > 0 ? { files: urls.slice(0, 30) } : { purge_everything: true };

const res = await fetch(`https://api.cloudflare.com/client/v4/zones/${zoneId}/purge_cache`, {
  method: "POST",
  headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  body: JSON.stringify(body),
});
const json = await res.json().catch(() => ({}));

if (!res.ok || !json.success) {
  console.error("Cloudflare purge failed:", res.status, JSON.stringify(json.errors ?? json));
  process.exit(1);
}
console.log(
  urls.length > 0
    ? `Cloudflare purge OK for ${body.files.length} URL(s).`
    : "Cloudflare purge OK (purge_everything)."
);
