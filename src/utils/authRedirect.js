const RETURN_TO_STORAGE_KEY = "lumgrid_return_to";

/**
 * Returns true if the given path belongs to an authentication flow route
 * that users should not be returned to after signing in or up.
 */
export function isAuthRoute(path = "") {
  if (typeof path !== "string") return false;
  const pathname = path.split(/[?#]/)[0].trim();
  return (
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname.startsWith("/auth/")
  );
}

/**
 * Formats a React Router location object or string path into a relative URL.
 */
export function formatLocationPath(target) {
  if (!target) return "";
  if (typeof target === "string") {
    return target.startsWith("/") ? target : "";
  }
  if (typeof target === "object" && typeof target.pathname === "string") {
    return `${target.pathname}${target.search || ""}${target.hash || ""}`;
  }
  return "";
}

/**
 * Persists the last non-auth route in sessionStorage so auth flows can
 * return users to the page they were browsing even after Google OAuth or tab refreshes.
 */
export function saveReturnPath(target) {
  const path = formatLocationPath(target);
  if (!path || isAuthRoute(path)) return;
  try {
    sessionStorage.setItem(RETURN_TO_STORAGE_KEY, path);
  } catch {
    // Ignore storage access failures in restricted environments
  }
}

/**
 * Resolves the safe post-authentication redirect path from router state,
 * falling back to the last tracked non-auth route or "/".
 */
export function getReturnPath(fromState) {
  const explicit = formatLocationPath(fromState);
  if (explicit && !isAuthRoute(explicit)) {
    return explicit;
  }

  try {
    const stored = sessionStorage.getItem(RETURN_TO_STORAGE_KEY);
    if (stored && stored.startsWith("/") && !isAuthRoute(stored)) {
      return stored;
    }
  } catch {
    // Ignore storage access failures
  }

  return "/";
}
