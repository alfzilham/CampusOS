import { assignmentCreateSchema, assignmentIdSchema, assignmentPatchSchema, gradeBodySchema, submissionBodySchema } from "../models/assignment-schema";
import { AppError } from "../services/app-error";
import * as service from "../services/assignment-service";
import type { AssignmentActor, AssignmentDependencies } from "../services/assignment-service";
import { createHandler, type HandlerDeps } from "../http/handler";

/** No token carries this scope: grading and assignment authoring need a web session. */
const STAFF = ["staff:web"] as const;

function id(params: Record<string, string>, name: string) {
  const parsed = assignmentIdSchema.safeParse(params[name]);
  if (!parsed.success) throw new AppError("INVALID_REQUEST", 400, "Identifier is invalid.");
  return parsed.data;
}

export function createAssignmentControllers(http: HandlerDeps<AssignmentActor>, deps: AssignmentDependencies) {
  return {
    list: createHandler(http, { scopes: STAFF, run: ({ actor, params }) => service.listAssignments(actor, id(params, "offeringId"), deps) }),
    create: createHandler(http, { scopes: STAFF, mutation: true, body: assignmentCreateSchema, run: ({ actor, params, body }) => service.createAssignment(actor, id(params, "offeringId"), body, deps) }),
    detail: createHandler(http, { scopes: STAFF, run: ({ actor, params }) => service.getAssignmentDetail(actor, id(params, "assignmentId"), deps) }),
    update: createHandler(http, { scopes: STAFF, mutation: true, body: assignmentPatchSchema, run: ({ actor, params, body }) => service.updateAssignment(actor, id(params, "assignmentId"), body, deps) }),
    remove: createHandler(http, { scopes: STAFF, mutation: true, run: ({ actor, params }) => service.deleteAssignment(actor, id(params, "assignmentId"), deps) }),
    grade: createHandler(http, { scopes: STAFF, mutation: true, body: gradeBodySchema, run: ({ actor, params, body }) => service.gradeSubmission(actor, id(params, "assignmentId"), id(params, "studentId"), body, deps) }),
    submission: createHandler(http, { scopes: ["tasks:read"], run: ({ actor, params }) => service.getOwnSubmission(actor, id(params, "taskId"), deps) }),
    submit: createHandler(http, { scopes: ["academic:write"], mutation: true, body: submissionBodySchema, run: ({ actor, params, body }) => service.submitOwn(actor, id(params, "taskId"), body, deps) }),
  };
}
