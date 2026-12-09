import "server-only";
import { getServerEnv } from "../env";
import { isFlagEnabled } from "../feature-flags";
import { auditRepository } from "../models/audit-model";
import { chatRepository } from "../models/chat-model";
import { recordAuditEvent } from "../services/audit-service";
import { assertCookieMutationOrigin, getAuthenticatedProfile } from "../services/auth-service";
import { getRealtimeTransport } from "../services/realtime";
import { createChatControllers } from "./chat-controllers";

const transport = getRealtimeTransport();

export const chatDependencies = {
  repository: chatRepository,
  audit: (event: Parameters<typeof recordAuditEvent>[0]) => recordAuditEvent(event, auditRepository),
  publish: (channel: string, event: Parameters<typeof transport.publish>[1]) => transport.publish(channel, event),
};

export const chatControllers = createChatControllers(
  { getActor: (request, scopes) => getAuthenticatedProfile(request, scopes), assertMutationOrigin: assertCookieMutationOrigin },
  chatDependencies,
  transport,
  () => isFlagEnabled("chat", getServerEnv()),
);
