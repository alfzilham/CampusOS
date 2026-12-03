import "server-only";
import { findAcademicModule, listAcademicModules } from "../models/academic-module-model";
import { getAuthenticatedProfile } from "../services/auth-service";
import { createAcademicModuleControllers } from "./academic-module-controller";

export const academicModuleControllers = createAcademicModuleControllers({
  getActor: (request, scopes) => getAuthenticatedProfile(request, scopes),
  repository: { listModules: listAcademicModules, findModule: findAcademicModule },
});
