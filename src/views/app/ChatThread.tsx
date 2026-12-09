import { useParams } from "@/lib/router";
import { ChatScreen } from "../../components/chat/ChatScreen";
import { ServerChat } from "../../components/chat/ServerChat";
import { FeatureGate } from "../../components/FeatureGate";
import { useDemo } from "../../lib/demo";

export default function ChatThread() {
  const { id } = useParams();
  const { demoMode } = useDemo();
  return demoMode ? <FeatureGate feature="chat"><ChatScreen selectedId={id} /></FeatureGate> : <ServerChat selectedId={id} />;
}
