import { announcementCreateSchema, classIdSchema, offeringPatchSchema, rosterAddSchema } from "../models/lecturer-class-schema";
import { AppError } from "../services/app-error";
import * as service from "../services/lecturer-class-service";
import type { ClassActor, LecturerClassDependencies } from "../services/lecturer-class-service";
import { createHandler, type HandlerDeps } from "../http/handler";

/** No token carries this scope: class management needs a web session. */
const STAFF = ["staff:web"] as const;

function id(params: Record<string, string>, name: string) {
  const parsed = classIdSchema.safeParse(params[name]);
  if (!parsed.success) throw new AppError("INVALID_REQUEST", 400, "Identifier is invalid.");
  return parsed.data;
}

export function createLecturerClassControllers(http: HandlerDeps<ClassActor>, deps: LecturerClassDependencies) {
  return {
    list: createHandler(http, { scopes: STAFF, run: ({ actor }) => service.listManagedOfferings(actor, deps) }),
    get: createHandler(http, { scopes: STAFF, run: ({ actor, params }) => service.getManagedOffering(actor, id(params, "offeringId"), deps) }),
    update: createHandler(http, { scopes: STAFF, mutation: true, body: offeringPatchSchema, run: ({ actor, params, body }) => service.updateManagedOffering(actor, id(params, "offeringId"), body, deps) }),
    rotateCode: createHandler(http, { scopes: STAFF, mutation: true, run: ({ actor, params }) => service.rotateJoinCode(actor, id(params, "offeringId"), deps) }),
    roster: createHandler(http, { scopes: STAFF, run: ({ actor, params }) => service.getRoster(actor, id(params, "offeringId"), deps) }),
    addStudent: createHandler(http, { scopes: STAFF, mutation: true, body: rosterAddSchema, run: ({ actor, params, body }) => service.addStudent(actor, id(params, "offeringId"), body.npm, deps) }),
    removeStudent: createHandler(http, { scopes: STAFF, mutation: true, run: ({ actor, params }) => service.removeStudent(actor, id(params, "offeringId"), id(params, "enrollmentId"), deps) }),
    postAnnouncement: createHandler(http, { scopes: STAFF, mutation: true, body: announcementCreateSchema, run: ({ actor, params, body }) => service.postAnnouncement(actor, id(params, "offeringId"), body, deps) }),
    deleteAnnouncement: createHandler(http, { scopes: STAFF, mutation: true, run: ({ actor, params }) => service.deleteAnnouncement(actor, id(params, "announcementId"), deps) }),
    /** Student and staff read; students need `academic:read`. */
    announcements: createHandler(http, { scopes: ["academic:read"], run: ({ actor, params }) => service.listAnnouncements(actor, id(params, "offeringId"), deps) }),
  };
}
