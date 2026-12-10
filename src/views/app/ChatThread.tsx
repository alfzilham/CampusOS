import { useParams } from "@/lib/router";
import { ServerChat } from "../../components/chat/ServerChat";

export default function ChatThread() {
  const { id } = useParams();
  return <ServerChat selectedId={id} />;
}
