/**
 * Shared SEO Title & Description Clamping Utilities
 * Ensures titles stay <= 60 chars and descriptions stay <= 155 chars
 * to prevent SERP truncation on Google search.
 */

export function clampTitle(title: string | null | undefined, maxLen = 60): string {
  if (!title) return "";
  let clean = title.replace(/\s+/g, " ").trim();
  // Normalize ampersand so it does not expand to &amp; (+4 chars) in HTML
  clean = clean.replace(/&amp;/gi, "and").replace(/&/g, "and");

  if (clean.length <= maxLen) return clean;

  // If stripping a trailing "| Optima Connect" fits under maxLen, prefer that
  const withoutBrand = clean.replace(/\s*\|\s*Optima Connect/gi, "").trim();
  if (withoutBrand.length <= maxLen) return withoutBrand;

  const cut = withoutBrand.slice(0, maxLen - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > 25 ? cut.slice(0, lastSpace) : cut).trimEnd() + "…";
}

export function clampDescription(desc: string | null | undefined, maxLen = 155): string {
  if (!desc) return "";
  const clean = desc.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) return clean;

  const cut = clean.slice(0, maxLen - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > 80 ? cut.slice(0, lastSpace) : cut).trimEnd() + "…";
}
