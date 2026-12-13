import "package:flutter_riverpod/flutter_riverpod.dart";

import "../../../core/network/api_client.dart";
import "../../../core/providers.dart";
import "../domain/campus_class.dart";

final classesRepositoryProvider = Provider<ClassesRepository>(
  (ref) => ClassesRepository(apiClient: ref.watch(apiClientProvider)),
);

final classCatalogProvider = FutureProvider.family<List<CampusClass>, bool>(
  (ref, archived) => ref.watch(classesRepositoryProvider).load(archived: archived),
);

final classDetailProvider = FutureProvider.family<CampusClass, String>(
  (ref, classId) => ref.watch(classesRepositoryProvider).loadDetail(classId),
);

class ClassesRepository {
  const ClassesRepository({required this.apiClient});

  final ApiClient apiClient;

  Future<List<CampusClass>> load({required bool archived}) async {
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

  Future<CampusClass> loadDetail(String classId) => apiClient.getClass(classId);
}
