import { assignmentControllers } from "@/server/controllers/assignment-controllers-runtime";
import { routeWith } from "@/server/http/handler";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const PUT = withApiLogging("/api/v1/lecturer/assignments/[assignmentId]/submissions/[studentId]/grade", "PUT", routeWith(assignmentControllers.grade, "assignmentId", "studentId"));
