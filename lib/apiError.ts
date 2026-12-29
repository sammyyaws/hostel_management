/** Turns any API failure into one sentence that is safe to show. */
export function apiErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again."
): string {
  if (!error || typeof error !== "object") return fallback;
  const { status, data } = error as { status?: number | string; data?: unknown };

  if (status === "FETCH_ERROR") {
    return "Could not reach the server. Check your connection and try again.";
  }
  if (status === 429) return "Too many attempts. Please wait a minute and try again.";
  if (typeof status === "number" && status >= 500) return fallback;

  if (data && typeof data === "object") {
    const messages = Object.values(data as Record<string, unknown>)
      .flat()
      .filter((item): item is string => typeof item === "string");
    if (messages.length) return messages.join(" ");
  }
  return fallback;
}
