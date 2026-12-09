import { ChatScreen } from "../../components/chat/ChatScreen";
import { ServerChat } from "../../components/chat/ServerChat";
import { FeatureGate } from "../../components/FeatureGate";
import { useDemo } from "../../lib/demo";

export default function Chat() {
  const { demoMode } = useDemo();
  return demoMode ? <FeatureGate feature="chat"><ChatScreen /></FeatureGate> : <ServerChat />;
}
