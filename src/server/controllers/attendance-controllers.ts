import { attendanceQuerySchema, checkInBodySchema, createSessionBodySchema, markBodySchema, offeringIdSchema, sessionIdSchema } from "../models/attendance-schema";
import { AppError } from "../services/app-error";
import { checkIn, closeAttendanceSession, createAttendanceSession, getAttendanceSession, getOwnAttendance, getQrToken, listAttendanceSessions, markAttendance } from "../services/attendance-service";
import type { AttendanceActor, AttendanceDependencies } from "../services/attendance-service";
import { createHandler, type HandlerDeps } from "../http/handler";

/** No access token carries this scope, so lecturer endpoints work only with a web session. */
const STAFF = ["staff:web"] as const;

function id(schema: typeof sessionIdSchema, params: Record<string, string>, name: string) {
  const parsed = schema.safeParse(params[name]);
  if (!parsed.success) throw new AppError("INVALID_REQUEST", 400, "Identifier is invalid.");
  return parsed.data;
}

export function createAttendanceControllers(http: HandlerDeps<AttendanceActor>, deps: AttendanceDependencies) {
  return {
    own: createHandler(http, { scopes: ["academic:read"], query: attendanceQuerySchema, run: ({ actor, query }) => getOwnAttendance(actor, query, deps) }),
    checkIn: createHandler(http, { scopes: ["academic:write"], mutation: true, body: checkInBodySchema, run: ({ actor, body }) => checkIn(actor, body.token, deps) }),
    createSession: createHandler(http, { scopes: STAFF, mutation: true, body: createSessionBodySchema, run: ({ actor, body, params }) => createAttendanceSession(actor, id(offeringIdSchema, params, "offeringId"), body, deps) }),
    qr: createHandler(http, { scopes: STAFF, run: ({ actor, params }) => getQrToken(actor, id(sessionIdSchema, params, "sessionId"), deps) }),
    sessions: createHandler(http, { scopes: STAFF, run: ({ actor, params }) => listAttendanceSessions(actor, id(offeringIdSchema, params, "offeringId"), deps) }),
    session: createHandler(http, { scopes: STAFF, run: ({ actor, params }) => getAttendanceSession(actor, id(sessionIdSchema, params, "sessionId"), deps) }),
    mark: createHandler(http, { scopes: STAFF, mutation: true, body: markBodySchema, run: ({ actor, params, body }) => markAttendance(actor, id(sessionIdSchema, params, "sessionId"), id(sessionIdSchema, params, "studentId"), body.status, deps) }),
    close: createHandler(http, { scopes: STAFF, mutation: true, run: ({ actor, params }) => closeAttendanceSession(actor, id(sessionIdSchema, params, "sessionId"), deps) }),
  };
}
