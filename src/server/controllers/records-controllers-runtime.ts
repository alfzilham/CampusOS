import "server-only";
import { recordsRepository } from "../models/records-model";
import { assertCookieMutationOrigin, getAuthenticatedProfile } from "../services/auth-service";
import { createRecordsControllers } from "./records-controllers";

export const recordsControllers = createRecordsControllers(
  { getActor: (request, scopes) => getAuthenticatedProfile(request, scopes), assertMutationOrigin: assertCookieMutationOrigin },
  recordsRepository,
);
