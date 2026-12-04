import { ChatScreen } from "../../components/chat/ChatScreen";
import { FeatureGate } from "../../components/FeatureGate";

export default function Chat() {
  return <FeatureGate feature="chat"><ChatScreen /></FeatureGate>;
}
