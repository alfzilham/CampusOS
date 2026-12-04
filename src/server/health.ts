type DatabasePing = () => Promise<void>;

const noStore = { "Cache-Control": "no-store" };

export function createHealthHandlers(pingDatabase: DatabasePing) {
  return {
    liveness() {
      return Response.json({ status: "ok" }, { headers: noStore });
    },

    async readiness() {
      try {
        await pingDatabase();
        return Response.json({ status: "ok" }, { headers: noStore });
      } catch {
        return Response.json({ status: "unavailable" }, { status: 503, headers: noStore });
      }
    },
  };
}
