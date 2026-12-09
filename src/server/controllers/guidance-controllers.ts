import { assignSchema, assignSupervisorSchema, consultationCreateSchema, consultationStatusQuerySchema, consultationUpdateSchema, guidanceIdSchema, projectDecisionSchema, projectLogSchema, projectProposalSchema } from "../models/guidance-schema";
import { AppError } from "../services/app-error";
import * as service from "../services/guidance-service";
import type { GuidanceActor, GuidanceDependencies } from "../services/guidance-service";
import { createHandler, type HandlerDeps } from "../http/handler";

const READ = ["academic:read"] as const;
const WRITE = ["academic:write"] as const;
/** No token carries this scope: staff and admin endpoints need a web session. */
const STAFF = ["staff:web"] as const;

function id(params: Record<string, string>, name: string) {
  const parsed = guidanceIdSchema.safeParse(params[name]);
  if (!parsed.success) throw new AppError("INVALID_REQUEST", 400, "Identifier is invalid.");
  return parsed.data;
}

export function createGuidanceControllers(http: HandlerDeps<GuidanceActor>, deps: GuidanceDependencies) {
  return {
    consultations: createHandler(http, { scopes: READ, run: ({ actor }) => service.listOwnConsultations(actor, deps) }),
    requestConsultation: createHandler(http, { scopes: WRITE, mutation: true, body: consultationCreateSchema, run: ({ actor, body }) => service.requestConsultation(actor, body, deps) }),
    cancelConsultation: createHandler(http, { scopes: WRITE, mutation: true, run: ({ actor, params }) => service.cancelOwnConsultation(actor, id(params, "consultationId"), deps) }),
    project: createHandler(http, { scopes: READ, run: ({ actor }) => service.getOwnProject(actor, deps) }),
    propose: createHandler(http, { scopes: WRITE, mutation: true, body: projectProposalSchema, run: ({ actor, body }) => service.proposeProject(actor, body, deps) }),
    studentLog: createHandler(http, { scopes: WRITE, mutation: true, body: projectLogSchema, run: ({ actor, body }) => service.addStudentLog(actor, body, deps) }),

    advisorConsultations: createHandler(http, { scopes: STAFF, query: consultationStatusQuerySchema, run: ({ actor, query }) => service.listAdvisorConsultations(actor, query, deps) }),
    updateConsultation: createHandler(http, { scopes: STAFF, mutation: true, body: consultationUpdateSchema, run: ({ actor, params, body }) => service.updateConsultation(actor, id(params, "consultationId"), body, deps) }),
    supervised: createHandler(http, { scopes: STAFF, run: ({ actor }) => service.listSupervised(actor, deps) }),
    decide: createHandler(http, { scopes: STAFF, mutation: true, body: projectDecisionSchema, run: ({ actor, params, body }) => service.decideProject(actor, id(params, "projectId"), body, deps) }),
    supervisorLog: createHandler(http, { scopes: STAFF, mutation: true, body: projectLogSchema, run: ({ actor, params, body }) => service.addSupervisorLog(actor, id(params, "projectId"), body, deps) }),

    assignAdvisor: createHandler(http, { scopes: STAFF, mutation: true, body: assignSchema, run: ({ actor, params, body }) => service.assignAdvisor(actor, id(params, "studentId"), body.advisorId, deps) }),
    assignSupervisor: createHandler(http, { scopes: STAFF, mutation: true, body: assignSupervisorSchema, run: ({ actor, params, body }) => service.assignSupervisor(actor, id(params, "projectId"), body.supervisorId, deps) }),
  };
}
