import "package:campusos/core/network/api_client.dart";
import "package:campusos/features/classes/data/classes_repository.dart";
import "package:campusos/features/classes/domain/campus_class.dart";
import "package:dio/dio.dart";
import "package:flutter_test/flutter_test.dart";

void main() {
  test("server class repository reads all pages with the archived filter", () async {
    final api = _FakeClassApiClient();
    final repository = ClassesRepository(isDemo: false, apiClient: api);

    final classes = await repository.load(archived: true);

    expect(classes.map((course) => course.id), ["archive-1", "archive-2"]);
    expect(api.requests, [
      (archived: true, page: 1, limit: 100),
      (archived: true, page: 2, limit: 100),
    ]);
  });

  test("demo repository never requests server data", () async {
    final api = _FakeClassApiClient();
    final repository = ClassesRepository(isDemo: true, apiClient: api);

    final classes = await repository.load(archived: false);

    expect(classes, isNotEmpty);
    expect(classes.every((course) => !course.archived), isTrue);
    expect(api.requests, isEmpty);
  });
}

class _FakeClassApiClient extends ApiClient {
  _FakeClassApiClient() : super(dio: Dio());

  final requests = <({bool archived, int page, int limit})>[];

  @override
  Future<CampusClassPage> getClassPage({
    required bool archived,
    int page = 1,
    int limit = 100,
  }) async {
    requests.add((archived: archived, page: page, limit: limit));
    final course = CampusClass(
      id: "archive-$page",
      courseId: "IF10$page",
      code: "IF10$page",
      title: "Kelas Arsip $page",
      termId: "2025-2",
      termLabel: "2025/2026 Genap",
      section: "A",
      credits: 2,
      archived: archived,
      source: "SIM Kuliah",
    );
    return CampusClassPage(items: [course], totalPages: 2);
  }
}
