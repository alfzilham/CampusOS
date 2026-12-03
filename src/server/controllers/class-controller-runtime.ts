import "server-only";
import { listOwnedClasses, findOwnedClass } from "../models/class-model";
import { getAuthenticatedProfile } from "../services/auth-service";
import { createClassControllers } from "./class-controller";

export const classControllers = createClassControllers({
  getActor: (request) => getAuthenticatedProfile(request, ["schedule:read"]),
  repository: { listOwnedClasses, findOwnedClass },
});
