import "dart:io";

import "package:campusos/features/home/domain/campus_models.dart";
import "package:campusos/features/tasks/domain/task_page.dart";

import "package:flutter_test/flutter_test.dart";
import "package:yaml/yaml.dart";

void main() {
  final document = loadYaml(File("../docs/openapi.yaml").readAsStringSync()) as YamlMap;
  final components = document["components"] as YamlMap;
  final schemas = components["schemas"] as YamlMap;

  Set<String> properties(String schemaName) {
    final schema = schemas[schemaName] as YamlMap;
    final fields = schema["properties"] as YamlMap;
    return fields.keys.cast<String>().toSet();
  }

  test("profile parser follows the OpenAPI profile schema", () {
    expect(properties("Profile"), containsAll({"id", "name", "email", "username", "role"}));
    final profile = Profile.fromJson({
      "id": "user-1",
      "name": "Mahasiswa Demo",
      "email": "demo@example.test",
      "username": null,
      "role": "student",
    });
    expect(profile.role, "student");
    expect(profile.username, isNull);
  });

  test("task parser follows all documented task fields and nullable values", () {
    expect(
      properties("Task"),
      containsAll({
        "id",
        "courseId",
        "title",
        "instructions",
        "category",
        "points",
        "postedAt",
        "dueAt",
        "status",
        "allowLate",
        "source",
      }),
    );
    final task = CampusTask.fromJson({
      "id": "task-1",
      "courseId": "course-1",
      "title": "Latihan",
      "instructions": "Kerjakan soal.",
      "category": "Tugas",
      "points": null,
      "postedAt": "2026-12-03T08:00:00Z",
      "dueAt": null,
      "status": "assigned",
      "allowLate": false,
      "source": "seed",
    });
    expect(task.dueAt, isNull);
    expect(task.points, isNull);
  });

  test("task pagination parser follows the documented envelope metadata", () {
    final paginatedMeta = schemas["PaginatedMeta"] as YamlMap;
    final composed = paginatedMeta["allOf"] as YamlList;
    final metaProperties = (composed[1] as YamlMap)["properties"] as YamlMap;
    final paginationSchema = metaProperties["pagination"] as YamlMap;
    final paginationProperties = paginationSchema["properties"] as YamlMap;
    expect(
      paginationProperties.keys.cast<String>().toSet(),
      containsAll({"page", "limit", "total", "totalPages"}),
    );
    final page = TaskPage.fromEnvelope({
      "data": [
        {
          "id": "task-1",
          "courseId": "course-1",
          "title": "Latihan",
          "instructions": "Kerjakan soal.",
          "category": "Tugas",
          "points": 10,
          "postedAt": "2026-12-03T08:00:00Z",
          "dueAt": null,
          "status": "assigned",
          "allowLate": false,
          "source": "seed",
        },
      ],
      "meta": {
        "pagination": {"page": 2, "limit": 20, "total": 21, "totalPages": 2},
      },
    });
    expect(page.tasks, hasLength(1));
    expect(page.pagination.page, 2);
    expect(page.pagination.totalPages, 2);
  });
}
