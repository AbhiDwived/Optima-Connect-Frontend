export const CANONICAL_BASE = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://www.optimaconnect.in"
).replace(/\/+$/, "");

const KEEP = ["page"] as const;

/**
 * Centralized Canonical URL Generator for Optima Connect.
 * Rules:
 * - Always uses CANONICAL_BASE (https://www.optimaconnect.in)
 * - Lowercase path, removes trailing slash (except root '/')
 * - Strips all tracking/sort/filter query parameters
 * - Only retains ?page=N when N is an integer greater than 1
 */
export function canonicalUrl(
  pathname: string,
  searchParams?: Record<string, string | number | undefined> | URLSearchParams
): string {
  let path = (pathname || "/").toLowerCase().trim();
  if (path.length > 1 && path.endsWith("/")) {
    path = path.replace(/\/+$/, "");
  }
  if (!path.startsWith("/")) {
    path = "/" + path;
  }

  const qs = new URLSearchParams();
  if (searchParams) {
    const getVal = (k: string) => {
      if (searchParams instanceof URLSearchParams) return searchParams.get(k);
      return searchParams[k] !== undefined && searchParams[k] !== null
        ? String(searchParams[k])
        : null;
    };

    for (const k of KEEP) {
      const v = getVal(k);
      if (k === "page" && v) {
        const num = Number(v);
        if (Number.isInteger(num) && num > 1) {
          qs.set(k, String(num));
        }
      }
    }
  }

  const q = qs.toString();
  // For root '/', return CANONICAL_BASE without trailing slash to match live canonical format
  if (path === "/") {
    return CANONICAL_BASE + (q ? "/?" + q : "");
  }
  return CANONICAL_BASE + path + (q ? "?" + q : "");
}
