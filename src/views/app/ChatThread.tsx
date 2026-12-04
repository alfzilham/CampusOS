import { useParams } from "@/lib/router";
import { ChatScreen } from "../../components/chat/ChatScreen";
import { FeatureGate } from "../../components/FeatureGate";

export default function ChatThread() {
  const { id } = useParams();
  return <FeatureGate feature="chat"><ChatScreen selectedId={id} /></FeatureGate>;
}
