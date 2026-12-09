import { chatControllers } from "@/server/controllers/chat-controllers-runtime";
import { routeWith } from "@/server/http/handler";
import { withApiLogging } from "@/server/http/server-logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
export const GET = withApiLogging("/api/v1/chat/conversations/[conversationId]/stream", "GET", routeWith(chatControllers.stream, "conversationId"));
