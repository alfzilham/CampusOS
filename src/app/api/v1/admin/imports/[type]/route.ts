import { importControllers } from "@/server/controllers/import-controllers-runtime";
import { routeWith } from "@/server/http/handler";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
/** Imports run in one database transaction and can take a while for large files. */
export const maxDuration = 60;
export const POST = withApiLogging("/api/v1/admin/imports/[type]", "POST", routeWith(importControllers.run, "type"));
