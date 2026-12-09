import { enrollBodySchema, enrollmentListQuerySchema, idParamSchema, offeringListQuerySchema } from "../models/academic-core-schema";
import { AppError } from "../services/app-error";
import { dropEnrollment, enroll, getKrs, getOffering, listOfferings, listSemesters } from "../services/enrollment-service";
import type { AcademicActor, EnrollmentDependencies } from "../services/enrollment-service";
import { createHandler, type HandlerDeps } from "../http/handler";

const READ = ["academic:read"] as const;
const WRITE = ["academic:write"] as const;

function requireId(params: Record<string, string>, name: string) {
  const parsed = idParamSchema.safeParse(params[name]);
  if (!parsed.success) throw new AppError("INVALID_REQUEST", 400, "Identifier is invalid.");
  return parsed.data;
}

export function createEnrollmentControllers(http: HandlerDeps<AcademicActor>, deps: EnrollmentDependencies) {
  return {
    semesters: createHandler(http, { scopes: READ, run: ({ actor }) => listSemesters(actor, deps) }),
    offerings: createHandler(http, { scopes: READ, query: offeringListQuerySchema, paginated: true, run: ({ actor, query }) => listOfferings(actor, query, deps) }),
    offering: createHandler(http, { scopes: READ, run: ({ actor, params }) => getOffering(actor, requireId(params, "offeringId"), deps) }),
    krs: createHandler(http, { scopes: READ, query: enrollmentListQuerySchema, run: ({ actor, query }) => getKrs(actor, query, deps) }),
    enroll: createHandler(http, { scopes: WRITE, mutation: true, body: enrollBodySchema, run: ({ actor, body }) => enroll(actor, body, deps) }),
    drop: createHandler(http, { scopes: WRITE, mutation: true, run: ({ actor, params }) => dropEnrollment(actor, requireId(params, "enrollmentId"), deps) }),
  };
}
