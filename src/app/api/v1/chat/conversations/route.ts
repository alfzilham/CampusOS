import { chatControllers } from "@/server/controllers/chat-controllers-runtime";
import { routeWith } from "@/server/http/handler";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const GET = withApiLogging("/api/v1/chat/conversations", "GET", routeWith(chatControllers.conversations));
export const POST = withApiLogging("/api/v1/chat/conversations", "POST", routeWith(chatControllers.open));
