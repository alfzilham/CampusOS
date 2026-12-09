import { financeQuerySchema, gradeQuerySchema } from "../models/records-schema";
import { getFinance, getKhs, getStudentCard } from "../services/records-service";
import type { RecordsActor, RecordsRepository } from "../services/records-service";
import { createHandler, type HandlerDeps } from "../http/handler";
import { jsonSuccess } from "../http/api-response";

const READ = ["academic:read"] as const;

export function createRecordsControllers(http: HandlerDeps<RecordsActor>, repository: RecordsRepository) {
  return {
    grades: createHandler(http, { scopes: READ, query: gradeQuerySchema, run: ({ actor, query }) => getKhs(actor, query, repository) }),
    studentCard: createHandler(http, { scopes: READ, run: ({ actor }) => getStudentCard(actor, repository) }),
    finance: async (request: Request) => {
      let captured: { total: number; page: number; limit: number } | undefined;
      const handler = createHandler(http, {
        scopes: READ, query: financeQuerySchema,
        run: async ({ actor, query }) => {
          const { page, data } = await getFinance(actor, query, repository);
          captured = { total: page.total, page: query.page, limit: query.limit };
          return data;
        },
      });
      const response = await handler(request);
      if (!response.ok || !captured) return response;
      const body = (await response.json()) as { data: unknown };
      return jsonSuccess(body.data, { page: captured.page, limit: captured.limit, total: captured.total, totalPages: Math.ceil(captured.total / captured.limit) });
    },
  };
}
