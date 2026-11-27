/**
 * Utility functions for syncing dashboard filter, search, sorting, and pagination
 * states with URL query parameters so that refreshing (F5/reload) does not remove filters.
 */

export function getUrlParam(key: string, defaultValue: string = ""): string {
  if (typeof window === "undefined") return defaultValue;
  try {
    const val = new URLSearchParams(window.location.search).get(key);
    return val !== null ? val : defaultValue;
  } catch {
    return defaultValue;
  }
}

export function getUrlArrayParam(key: string, defaultValue: string[] = []): string[] {
  if (typeof window === "undefined") return defaultValue;
  try {
    const val = new URLSearchParams(window.location.search).get(key);
    if (!val) return defaultValue;
    return val.split(",").map((s) => decodeURIComponent(s.trim())).filter(Boolean);
  } catch {
    return defaultValue;
  }
}

export function getUrlNumberParam(key: string, defaultValue: number): number {
  if (typeof window === "undefined") return defaultValue;
  try {
    const val = new URLSearchParams(window.location.search).get(key);
    if (val === null || val === "") return defaultValue;
    const num = Number(val);
    return Number.isFinite(num) ? num : defaultValue;
  } catch {
    return defaultValue;
  }
}

export function getUrlBooleanParam(key: string, defaultValue: boolean): boolean {
  if (typeof window === "undefined") return defaultValue;
  try {
    const val = new URLSearchParams(window.location.search).get(key);
    if (val === null || val === "") return defaultValue;
    return val === "true" || val === "1";
  } catch {
    return defaultValue;
  }
}

export function updateUrlParams(
  updates: Record<string, string | number | boolean | string[] | null | undefined>,
  defaults: Record<string, string | number | boolean | string[] | null | undefined> = {}
): void {
  if (typeof window === "undefined") return;

  try {
    const url = new URL(window.location.href);
    const searchParams = url.searchParams;

    for (const [key, value] of Object.entries(updates)) {
      const def = defaults[key];

      if (value === undefined || value === null || value === "") {
        searchParams.delete(key);
      } else if (Array.isArray(value)) {
        if (value.length === 0 || (Array.isArray(def) && value.length === def.length && value.every((v, i) => v === def[i]))) {
          searchParams.delete(key);
        } else {
          searchParams.set(key, value.map((v) => encodeURIComponent(v)).join(","));
        }
      } else if (def !== undefined && value === def) {
        searchParams.delete(key);
      } else {
        searchParams.set(key, String(value));
      }
    }

    const newSearch = searchParams.toString();
    const newRelativePathQuery =
      window.location.pathname + (newSearch ? `?${newSearch}` : "") + window.location.hash;

    const currentSearch = window.location.search.replace(/^\?/, "");
    if (currentSearch !== newSearch) {
      window.history.replaceState(window.history.state, "", newRelativePathQuery);
    }
  } catch (err) {
    // Fail-safe to ensure URL sync never breaks UI rendering
    console.error("Error updating URL params:", err);
  }
}
