/** Validate the server environment before Next.js starts serving requests. */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("./server/env");
  }
}

/** Report unhandled server errors with scrubbed text and a query-free path only. */
export async function onRequestError(error: unknown, request: { path: string; method: string }) {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { captureException } = await import("./server/monitoring");
  const digest = typeof error === "object" && error !== null && "digest" in error ? String((error as { digest: unknown }).digest) : undefined;
  await captureException(error, { route: request.path, method: request.method, digest });
}
