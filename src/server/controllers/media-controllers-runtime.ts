import "server-only";
import { auditRepository } from "../models/audit-model";
import { mediaRepository } from "../models/media-model";
import { recordAuditEvent } from "../services/audit-service";
import { assertCookieMutationOrigin, getAuthenticatedProfile } from "../services/auth-service";
import { getServerEnv } from "../env";
import { isFlagEnabled } from "../feature-flags";
import { getStorageService } from "../services/storage";
import type { MediaDependencies } from "../services/media-service";
import { createMediaControllers } from "./media-controllers";

export const mediaDependencies: MediaDependencies = { repository: mediaRepository, get storage() { return getStorageService(); }, audit: (event) => recordAuditEvent(event, auditRepository) };

export const mediaControllers = createMediaControllers(
  { getActor: (request, scopes) => getAuthenticatedProfile(request, scopes), assertMutationOrigin: assertCookieMutationOrigin },
  mediaDependencies,
  () => isFlagEnabled("media", getServerEnv()),
);
