import "server-only";
import { InProcessRealtimeTransport, type RealtimeTransport } from "./realtime-transport";

const globalForRealtime = globalThis as unknown as { campusosRealtime?: RealtimeTransport };

export function getRealtimeTransport(): RealtimeTransport {
  globalForRealtime.campusosRealtime ??= new InProcessRealtimeTransport();
  return globalForRealtime.campusosRealtime;
}
