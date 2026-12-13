import "package:flutter_riverpod/flutter_riverpod.dart";

import "../domain/academic_module.dart";
import "academic_repository.dart";

final academicModulesProvider = FutureProvider<List<AcademicModule>>(
  (ref) => ref.watch(academicRepositoryProvider).loadModules(),
);

final academicModuleProvider = FutureProvider.family<AcademicModule?, String>(
  (ref, slug) => ref.watch(academicRepositoryProvider).loadModule(slug: slug),
);
