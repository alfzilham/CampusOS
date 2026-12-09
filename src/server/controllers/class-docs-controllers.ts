import { calendarInputSchema, calendarQuerySchema, contractInputSchema, docIdSchema, rpsInputSchema } from "../models/class-docs-schema";
import { AppError } from "../services/app-error";
import { createCalendarEvent, deleteCalendarEvent, getContract, getRps, listCalendar, saveContract, saveRps } from "../services/class-docs-service";
import type { ClassDocsDependencies, DocsActor } from "../services/class-docs-service";
import { createHandler, type HandlerDeps } from "../http/handler";

const READ = ["academic:read"] as const;
/** No token carries this scope: staff writes need a web session. */
const STAFF = ["staff:web"] as const;

function id(params: Record<string, string>, name: string) {
  const parsed = docIdSchema.safeParse(params[name]);
  if (!parsed.success) throw new AppError("INVALID_REQUEST", 400, "Identifier is invalid.");
  return parsed.data;
}

export function createClassDocsControllers(http: HandlerDeps<DocsActor>, deps: ClassDocsDependencies) {
  return {
    rps: createHandler(http, { scopes: READ, run: ({ actor, params }) => getRps(actor, id(params, "offeringId"), deps) }),
    saveRps: createHandler(http, { scopes: STAFF, mutation: true, body: rpsInputSchema, run: ({ actor, params, body }) => saveRps(actor, id(params, "offeringId"), body, deps) }),
    contract: createHandler(http, { scopes: READ, run: ({ actor, params }) => getContract(actor, id(params, "offeringId"), deps) }),
    saveContract: createHandler(http, { scopes: STAFF, mutation: true, body: contractInputSchema, run: ({ actor, params, body }) => saveContract(actor, id(params, "offeringId"), body, deps) }),
    calendar: createHandler(http, { scopes: READ, query: calendarQuerySchema, run: ({ actor, query }) => listCalendar(actor, query, deps) }),
    createEvent: createHandler(http, { scopes: STAFF, mutation: true, body: calendarInputSchema, run: ({ actor, body }) => createCalendarEvent(actor, body, deps) }),
    deleteEvent: createHandler(http, { scopes: STAFF, mutation: true, run: ({ actor, params }) => deleteCalendarEvent(actor, id(params, "eventId"), deps) }),
  };
}
