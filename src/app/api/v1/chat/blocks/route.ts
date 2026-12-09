import { chatControllers } from "@/server/controllers/chat-controllers-runtime";
import { routeWith } from "@/server/http/handler";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const GET = withApiLogging("/api/v1/chat/blocks", "GET", routeWith(chatControllers.blocks));
export const POST = withApiLogging("/api/v1/chat/blocks", "POST", routeWith(chatControllers.block));
