import { z } from "zod";
import { importTypeSchema, MAX_IMPORT_BYTES, TEMPLATES } from "../models/import-schema";
import { AppError } from "../services/app-error";
import { runImport, type ImportActor, type ImportDependencies } from "../services/import-service";
import { createHandler, type HandlerDeps } from "../http/handler";

/** No token carries this scope: imports need an admin web session. */
const STAFF = ["staff:web"] as const;
const querySchema = z.object({ dryRun: z.enum(["true", "false"]).default("true").transform((v) => v === "true") });

function typeOf(params: Record<string, string>) {
  const parsed = importTypeSchema.safeParse(params.type);
  if (!parsed.success) throw new AppError("INVALID_REQUEST", 400, "Jenis impor tidak dikenal.");
  return parsed.data;
}

export function createImportControllers(http: HandlerDeps<ImportActor>, deps: ImportDependencies) {
  return {
    run: createHandler(http, { scopes: STAFF, mutation: true, query: querySchema, text: { maxBytes: MAX_IMPORT_BYTES + 1024 }, run: ({ actor, params, query, text }) => runImport(actor, typeOf(params), text, query.dryRun, deps) }),
    template: createHandler(http, {
      scopes: STAFF, rawResponse: true,
      run: async ({ actor, params }) => {
        if (actor.role !== "admin") throw new AppError("FORBIDDEN", 403, "You do not have permission to perform this action.");
        const type = typeOf(params);
        return new Response(TEMPLATES[type], { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="template-${type}.csv"`, "Cache-Control": "no-store" } });
      },
    }),
  };
}
