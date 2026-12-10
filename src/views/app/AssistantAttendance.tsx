import { Navigate } from "@/lib/router";

/** Assistant work lives in the staff area. */
export default function AssistantAttendance() {
  return <Navigate to="/staff/asisten" replace />;
}
