import "server-only";
import { auditRepository } from "../models/audit-model";
import { contentRepository } from "../models/content-model";
import { recordAuditEvent } from "../services/audit-service";
import { assertCookieMutationOrigin, getAuthenticatedProfile } from "../services/auth-service";
import { setMessageHidden } from "../services/chat-service";
import { takedownMedia } from "../services/media-service";
import { chatDependencies } from "./chat-controllers-runtime";
import { mediaDependencies } from "./media-controllers-runtime";
import { createContentControllers } from "./content-controllers";

export const contentControllers = createContentControllers(
  { getActor: (request, scopes) => getAuthenticatedProfile(request, scopes), assertMutationOrigin: assertCookieMutationOrigin },
  {
    repository: contentRepository,
    audit: (event) => recordAuditEvent(event, auditRepository),
    hideMessage: (actor, messageId) => setMessageHidden(actor, messageId, true, chatDependencies),
    removeMedia: (actor, mediaId) => takedownMedia(actor, mediaId, mediaDependencies),
  },
);
