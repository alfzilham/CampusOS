export interface RealtimeEvent {
  /** Monotonic id so clients can resume by polling with `?after=<id>`; polling stays the source of truth. */
  id: string;
  type: string;
  data: unknown;
}

export type RealtimeHandler = (event: RealtimeEvent) => void;

/** Swap point: today in-process, later Redis/Ably/etc. Delivery is best effort; clients poll to catch up. */
export interface RealtimeTransport {
  publish(channel: string, event: RealtimeEvent): void;
  subscribe(channel: string, handler: RealtimeHandler): () => void;
}

export class InProcessRealtimeTransport implements RealtimeTransport {
  private readonly channels = new Map<string, Set<RealtimeHandler>>();

  publish(channel: string, event: RealtimeEvent) {
    for (const handler of [...(this.channels.get(channel) ?? [])]) {
      try { handler(event); } catch { /* one broken subscriber must not affect others */ }
    }
  }

  subscribe(channel: string, handler: RealtimeHandler) {
    const handlers = this.channels.get(channel) ?? new Set();
    handlers.add(handler);
    this.channels.set(channel, handlers);
    return () => {
      handlers.delete(handler);
      if (handlers.size === 0) this.channels.delete(channel);
    };
  }
}

export function formatSseEvent(event: RealtimeEvent): string {
  const data = JSON.stringify(event.data).replace(/\r?\n/g, "");
  const safe = (value: string) => value.replace(/[\r\n]/g, "");
  return `id: ${safe(event.id)}\nevent: ${safe(event.type)}\ndata: ${data}\n\n`;
}

/**
 * Builds a Server-Sent Events response. Authorization of `channel` must happen in the caller (service layer)
 * before this is invoked. A heartbeat comment keeps proxies from closing idle streams.
 */
export function createSseResponse(options: {
  transport: RealtimeTransport;
  channel: string;
  signal: AbortSignal;
  heartbeatMs?: number;
}): Response {
  const encoder = new TextEncoder();
  let cleanup = () => {};
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const write = (chunk: string) => { try { controller.enqueue(encoder.encode(chunk)); } catch { cleanup(); } };
      const unsubscribe = options.transport.subscribe(options.channel, (event) => write(formatSseEvent(event)));
      const timer = setInterval(() => write(": keep-alive\n\n"), options.heartbeatMs ?? 20000);
      cleanup = () => {
        clearInterval(timer);
        unsubscribe();
        try { controller.close(); } catch { /* already closed */ }
      };
      options.signal.addEventListener("abort", cleanup, { once: true });
      write(": connected\n\n");
    },
    cancel() { cleanup(); },
  });
  return new Response(stream, {
    headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-store, no-transform", Connection: "keep-alive", "X-Accel-Buffering": "no" },
  });
}
