import { useParams } from "@/lib/router";
import { ChatScreen } from "../../components/chat/ChatScreen";

export default function ChatThread() {
  const { id } = useParams();
  return <ChatScreen selectedId={id} />;
}
