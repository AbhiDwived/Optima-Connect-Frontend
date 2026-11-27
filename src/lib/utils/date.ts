
const pad2 = (n: number) => String(n).padStart(2, "0");

export const formatDate = (
  date: string | number | Date | null | undefined,
  fallback = "N/A"
): string => {
  if (date === null || date === undefined || date === "") return fallback;
  const d = date instanceof Date ? date : new Date(date);
  if (isNaN(d.getTime())) return fallback;
  return `${pad2(d.getUTCDate())}-${pad2(d.getUTCMonth() + 1)}-${String(d.getUTCFullYear()).slice(-2)}`;
};

export const formatDateTime = (
  date: string | number | Date | null | undefined,
  fallback = "N/A"
): string => {
  if (date === null || date === undefined || date === "") return fallback;
  const d = date instanceof Date ? date : new Date(date);
  if (isNaN(d.getTime())) return fallback;
  const hours = pad2(d.getUTCHours());
  const minutes = pad2(d.getUTCMinutes());
  return `${formatDate(d, fallback)}, ${hours}:${minutes}`;
};

const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const formatDateShortMonth = (
  date: string | number | Date | null | undefined,
  fallback = "N/A"
): string => {
  if (date === null || date === undefined || date === "") return fallback;
  const d = date instanceof Date ? date : new Date(date);
  if (isNaN(d.getTime())) return fallback;
  return `${pad2(d.getUTCDate())}-${SHORT_MONTHS[d.getUTCMonth()]}-${String(d.getUTCFullYear()).slice(-2)}`;
};
