import { adminNewsQuerySchema, contentIdSchema, newsCreateSchema, newsListQuerySchema, newsPatchSchema, reportCreateSchema, reportQuerySchema, reportResolveSchema } from "../models/content-schema";
import { AppError } from "../services/app-error";
import * as service from "../services/content-service";
import type { ContentActor, ContentDependencies } from "../services/content-service";
import { createHandler, type HandlerDeps } from "../http/handler";

/** No token carries this scope: the CMS and moderation queue need an admin web session. */
const STAFF = ["staff:web"] as const;

function id(params: Record<string, string>, name: string) {
  const parsed = contentIdSchema.safeParse(params[name]);
  if (!parsed.success) throw new AppError("INVALID_REQUEST", 400, "Identifier is invalid.");
  return parsed.data;
}

export function createContentControllers(http: HandlerDeps<ContentActor>, deps: ContentDependencies) {
  return {
    list: createHandler(http, { scopes: ["academic:read"], query: newsListQuerySchema, paginated: true, run: ({ actor, query }) => service.listNews(actor, query, deps) }),
    get: createHandler(http, { scopes: ["academic:read"], run: ({ actor, params }) => service.getNews(actor, id(params, "slug"), deps) }),
    report: createHandler(http, { scopes: ["academic:write"], mutation: true, body: reportCreateSchema, run: ({ actor, body }) => service.fileReport(actor, body, deps) }),

    adminList: createHandler(http, { scopes: STAFF, query: adminNewsQuerySchema, paginated: true, run: ({ actor, query }) => service.listAdminNews(actor, query, deps) }),
    adminGet: createHandler(http, { scopes: STAFF, run: ({ actor, params }) => service.getAdminNews(actor, id(params, "newsId"), deps) }),
    create: createHandler(http, { scopes: STAFF, mutation: true, body: newsCreateSchema, run: ({ actor, body }) => service.createNews(actor, body, deps) }),
    update: createHandler(http, { scopes: STAFF, mutation: true, body: newsPatchSchema, run: ({ actor, params, body }) => service.updateNews(actor, id(params, "newsId"), body, deps) }),
    publish: createHandler(http, { scopes: STAFF, mutation: true, run: ({ actor, params }) => service.publishNews(actor, id(params, "newsId"), true, deps) }),
    unpublish: createHandler(http, { scopes: STAFF, mutation: true, run: ({ actor, params }) => service.publishNews(actor, id(params, "newsId"), false, deps) }),
    remove: createHandler(http, { scopes: STAFF, mutation: true, run: ({ actor, params }) => service.deleteNews(actor, id(params, "newsId"), deps) }),

    reports: createHandler(http, { scopes: STAFF, query: reportQuerySchema, paginated: true, run: ({ actor, query }) => service.listReports(actor, query, deps) }),
    resolve: createHandler(http, { scopes: STAFF, mutation: true, body: reportResolveSchema, run: ({ actor, params, body }) => service.resolveReport(actor, id(params, "reportId"), body, deps) }),
  };
}
