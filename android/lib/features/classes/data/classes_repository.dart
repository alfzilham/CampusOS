import "package:flutter_riverpod/flutter_riverpod.dart";

import "../../../core/errors/app_error.dart";
import "../../../core/network/api_client.dart";
import "../../../core/providers.dart";
import "../../auth/presentation/auth_controller.dart";
import "../domain/campus_class.dart";

final classesRepositoryProvider = Provider<ClassesRepository>(
  (ref) => ClassesRepository(
    isDemo: ref.watch(authControllerProvider).isDemo,
    apiClient: ref.watch(apiClientProvider),
  ),
);

final classCatalogProvider = FutureProvider.family<List<CampusClass>, bool>(
  (ref, archived) => ref.watch(classesRepositoryProvider).load(archived: archived),
);

final classDetailProvider = FutureProvider.family<CampusClass, String>(
  (ref, classId) => ref.watch(classesRepositoryProvider).loadDetail(classId),
);

class ClassesRepository {
  const ClassesRepository({required this.isDemo, required this.apiClient});

  final bool isDemo;
  final ApiClient apiClient;

  Future<List<CampusClass>> load({required bool archived}) async {
    if (isDemo) {
      return CampusClass.demo
          .where((course) => course.archived == archived)
          .toList(growable: false);
    }

    final result = <CampusClass>[];
    var pageNumber = 1;
    late CampusClassPage page;
    do {
      page = await apiClient.getClassPage(archived: archived, page: pageNumber, limit: 100);
      result.addAll(page.items);
      pageNumber++;
    } while (pageNumber <= page.totalPages);
    return result;
  }

  Future<CampusClass> loadDetail(String classId) async {
    if (!isDemo) return apiClient.getClass(classId);
    return CampusClass.demo.where((course) => course.id == classId).firstOrNull ??
        (throw const AppError("Kelas tidak ditemukan."));
  }
}
