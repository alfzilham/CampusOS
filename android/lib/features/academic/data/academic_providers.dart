import "package:flutter_riverpod/flutter_riverpod.dart";

import "../../auth/presentation/auth_controller.dart";
import "../domain/academic_module.dart";
import "academic_repository.dart";

final academicModulesProvider = FutureProvider<List<AcademicModule>>((ref) {
  final isDemo = ref.watch(authControllerProvider).isDemo;
  return ref.watch(academicRepositoryProvider).loadModules(isDemo: isDemo);
});

final academicModuleProvider = FutureProvider.family<AcademicModule?, String>((ref, slug) {
  final isDemo = ref.watch(authControllerProvider).isDemo;
  return ref.watch(academicRepositoryProvider).loadModule(slug: slug, isDemo: isDemo);
});
