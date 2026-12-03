import "dart:io";

import "package:campusos/features/home/domain/campus_models.dart";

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
}
