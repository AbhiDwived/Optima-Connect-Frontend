/**
 * Lightweight client-side authentication check.
 * Strictly verifies whether an active auth cookie or token exists before firing
 * user-specific APIs (/api/users/*, /api/wishlist*, /api/notifications/*).
 */

export function hasAuthSession(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const cookies = document.cookie || "";
    if (
      cookies.includes("ig_access=") ||
      cookies.includes("__Host-ig_access=") ||
      cookies.includes("refreshToken=")
    ) {
      return true;
    }
    const token = localStorage.getItem("accessToken") || localStorage.getItem("token");
    if (token && token !== "cookie-session" && token.trim().length > 10) {
      return true;
    }
  } catch {}
  return false;
}
