import { blockSchema, chatIdSchema, messagesQuerySchema, openDirectSchema, peopleQuerySchema, readSchema, sendMessageSchema } from "../models/chat-schema";
import { AppError } from "../services/app-error";
import * as service from "../services/chat-service";
import { chatChannel, type ChatActor, type ChatDependencies } from "../services/chat-service";
import { createSseResponse, type RealtimeTransport } from "../services/realtime/realtime-transport";
import { createHandler, type HandlerDeps } from "../http/handler";
import { internalError, jsonError } from "../http/api-response";

/** No token carries this scope: the live stream and moderation need a web session (EventSource cannot send bearer tokens). */
const WEB_ONLY = ["staff:web"] as const;

function id(params: Record<string, string>, name: string) {
  const parsed = chatIdSchema.safeParse(params[name]);
  if (!parsed.success) throw new AppError("INVALID_REQUEST", 400, "Identifier is invalid.");
  return parsed.data;
}

export function createChatControllers(http: HandlerDeps<ChatActor>, deps: ChatDependencies, transport: RealtimeTransport, enabled: () => boolean = () => true) {
  const gate = () => { if (!enabled()) throw new AppError("NOT_FOUND", 404, "Fitur pesan belum tersedia."); };
  return {
    conversations: createHandler(http, { scopes: ["academic:read"], run: ({ actor }) => { gate(); return service.listConversations(actor, deps); } }),
    open: createHandler(http, { scopes: ["academic:write"], mutation: true, body: openDirectSchema, run: ({ actor, body }) => { gate(); return service.openDirect(actor, body.userId, deps); } }),
    people: createHandler(http, { scopes: ["academic:read"], query: peopleQuerySchema, run: ({ actor, query }) => { gate(); return service.listPeople(actor, query, deps); } }),
    messages: createHandler(http, { scopes: ["academic:read"], query: messagesQuerySchema, run: ({ actor, query, params }) => { gate(); return service.listMessages(actor, id(params, "conversationId"), query, deps); } }),
    send: createHandler(http, { scopes: ["academic:write"], mutation: true, body: sendMessageSchema, run: ({ actor, body, params }) => { gate(); return service.sendMessage(actor, id(params, "conversationId"), body, deps); } }),
    read: createHandler(http, { scopes: ["academic:write"], mutation: true, body: readSchema, run: ({ actor, body, params }) => { gate(); return service.markRead(actor, id(params, "conversationId"), body.upToSeq ?? null, deps); } }),
    blocks: createHandler(http, { scopes: ["academic:read"], run: ({ actor }) => { gate(); return service.listBlocks(actor, deps); } }),
    block: createHandler(http, { scopes: ["academic:write"], mutation: true, body: blockSchema, run: ({ actor, body }) => { gate(); return service.blockUser(actor, body.userId, deps); } }),
    unblock: createHandler(http, { scopes: ["academic:write"], mutation: true, run: ({ actor, params }) => { gate(); return service.unblockUser(actor, id(params, "userId"), deps); } }),

    /** Server-Sent Events. Polling `messages?after=` stays the source of truth; this only lowers latency. */
    stream: async (request: Request, params: Record<string, string> = {}): Promise<Response> => {
      try {
        gate();
        const actor = await http.getActor(request, WEB_ONLY);
        if (!actor) return jsonError(new AppError("UNAUTHENTICATED", 401, "Authentication is required."));
        const conversationId = id(params, "conversationId");
        await service.assertCanStream(actor, conversationId, deps);
        return createSseResponse({ transport, channel: chatChannel(conversationId), signal: request.signal });
      } catch (error) {
        return error instanceof AppError ? jsonError(error) : internalError();
      }
    },

    hide: createHandler(http, { scopes: WEB_ONLY, mutation: true, run: ({ actor, params }) => service.setMessageHidden(actor, id(params, "messageId"), true, deps) }),
    restore: createHandler(http, { scopes: WEB_ONLY, mutation: true, run: ({ actor, params }) => service.setMessageHidden(actor, id(params, "messageId"), false, deps) }),
  };
}
