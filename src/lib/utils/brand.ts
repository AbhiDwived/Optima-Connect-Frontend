export function normalizeBrandName(name: string): string {
  if (!name) return "";
  return name.replace(/[\u200B-\u200D\uFEFF\u200E\u200F]/g, "").trim().toLowerCase();
}
