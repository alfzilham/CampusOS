import { Navigate } from "@/lib/router";

/** Assistant work lives in the staff area. */
export default function AssistantSchedule() {
  return <Navigate to="/staff/asisten" replace />;
}
