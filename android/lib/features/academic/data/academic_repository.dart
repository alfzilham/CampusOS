import "package:flutter_riverpod/flutter_riverpod.dart";

import "../../../core/errors/app_error.dart";
import "../../../core/network/api_client.dart";
import "../../../core/providers.dart";
import "../domain/academic_module.dart";

final academicRepositoryProvider = Provider<AcademicRepository>(
  (ref) => ApiAcademicRepository(ref.watch(apiClientProvider)),
);

abstract interface class AcademicRepository {
  Future<List<AcademicModule>> loadModules();
  Future<AcademicModule?> loadModule({required String slug});
}

class ApiAcademicRepository implements AcademicRepository {
  const ApiAcademicRepository(this._apiClient);

  final ApiClient _apiClient;

  @override
  Future<List<AcademicModule>> loadModules() async {
    final modules = <AcademicModule>[];
    var currentPage = 1;
    late AcademicModulePage page;
    do {
      page = await _apiClient.getAcademicModulePage(page: currentPage, limit: 100);
      modules.addAll(page.items);
      currentPage++;
    } while (currentPage <= page.totalPages);
    return modules;
  }

  @override
  Future<AcademicModule?> loadModule({required String slug}) async {
    try {
      return await _apiClient.getAcademicModule(slug);
    } on AppError catch (error) {
      if (error.code == "NOT_FOUND") return null;
      rethrow;
    }
  }
}
