import { assistantAddSchema } from "../models/lab-schema";
import { classIdSchema } from "../models/lecturer-class-schema";
import { AppError } from "../services/app-error";
import * as service from "../services/lab-service";
import type { LabActor, LabDependencies } from "../services/lab-service";
import { createHandler, type HandlerDeps } from "../http/handler";

/** No token carries this scope: lab management and assistant screens need a web session. */
const STAFF = ["staff:web"] as const;

function id(params: Record<string, string>, name: string) {
  const parsed = classIdSchema.safeParse(params[name]);
  if (!parsed.success) throw new AppError("INVALID_REQUEST", 400, "Identifier is invalid.");
  return parsed.data;
}

export function createLabControllers(http: HandlerDeps<LabActor>, deps: LabDependencies) {
  return {
    assistants: createHandler(http, { scopes: STAFF, run: ({ actor, params }) => service.listAssistants(actor, id(params, "offeringId"), deps) }),
    assign: createHandler(http, { scopes: STAFF, mutation: true, body: assistantAddSchema, run: ({ actor, params, body }) => service.assignAssistant(actor, id(params, "offeringId"), body.npm, deps) }),
    unassign: createHandler(http, { scopes: STAFF, mutation: true, run: ({ actor, params }) => service.removeAssistant(actor, id(params, "offeringId"), id(params, "assistantId"), deps) }),
    offerings: createHandler(http, { scopes: STAFF, run: ({ actor }) => service.listAssistedOfferings(actor, deps) }),
    schedule: createHandler(http, { scopes: STAFF, run: ({ actor }) => service.assistantSchedule(actor, deps) }),
  };
}
