/** Validate the server environment before Next.js starts serving requests. */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("./server/env");
  }
}
