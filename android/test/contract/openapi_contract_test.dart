import "dart:io";

import "package:campusos/features/classes/domain/campus_class.dart";
import "package:campusos/features/home/domain/campus_models.dart";
import "package:campusos/features/notifications/domain/campus_notification.dart";
import "package:campusos/features/schedule/domain/schedule_models.dart";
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

  test("class parser follows the OpenAPI class schema and offering ids", () {
    expect(
      properties("Class"),
      containsAll({
        "id",
        "courseId",
        "termId",
        "termLabel",
        "code",
        "title",
        "section",
        "sks",
        "archived",
        "source",
        "events",
      }),
    );
    final campusClass = CampusClass.fromJson({
      "id": "offering-1",
      "courseId": "offering-1",
      "termId": "semester-2026-1",
      "termLabel": "2026/2027 Ganjil",
      "code": "IF101",
      "title": "Pemrograman Dasar",
      "section": "A",
      "sks": 3,
      "archived": false,
      "source": "CampusOS",
      "events": [
        {
          "startsAt": "2026-09-07T01:00:00.000Z",
          "endsAt": null,
          "room": null,
          "kind": "kuliah",
        },
      ],
    });
    expect(campusClass.id, "offering-1");
    expect(campusClass.courseId, "offering-1");
    expect(campusClass.termId, "semester-2026-1");
    expect(campusClass.events.single.room, isNull);
  });

  test("classes path documents the class-offering and semester id semantics", () {
    final paths = document["paths"] as YamlMap;
    final classes = paths["/api/v1/classes"] as YamlMap;
    final description = (classes["get"] as YamlMap)["description"] as String;
    expect(description, contains("class offering id"));
    expect(description, contains("semester id"));
  });

  test("schedule parsers follow the OpenAPI schedule schemas", () {
    expect(properties("ScheduleTerm"), containsAll({"id", "label", "active"}));
    expect(
      properties("ScheduleCourse"),
      containsAll({"id", "termId", "code", "title", "section", "sks", "events"}),
    );
    expect(
      properties("ScheduleEvent"),
      containsAll({
        "id",
        "courseId",
        "title",
        "kind",
        "startsAt",
        "endsAt",
        "room",
        "source",
        "courseCode",
        "section",
        "sks",
      }),
    );

    final term = ScheduleTerm.fromJson({
      "id": "semester-2026-1",
      "label": "2026/2027 Ganjil",
      "active": true,
    });
    final course = ScheduleCourse.fromJson({
      "id": "offering-1",
      "termId": term.id,
      "code": "IF101",
      "title": "Pemrograman Dasar",
      "section": "A",
      "sks": 3,
      "events": [
        {"startsAt": "2026-09-07T01:00:00.000Z", "endsAt": null},
      ],
    });
    final event = ScheduleEvent.fromJson({
      "id": "event-1",
      "courseId": "offering-1",
      "title": "Pemrograman Dasar",
      "kind": "kuliah",
      "startsAt": "2026-09-07T01:00:00.000Z",
      "endsAt": null,
      "room": null,
      "source": "CampusOS",
      "courseCode": "IF101",
      "section": "A",
      "sks": 3,
    });

    expect(course.termId, "semester-2026-1");
    expect(course.events.single.endsAt, isNull);
    expect(event.courseId, "offering-1");
    expect(event.room, isNull);
  });

  test("notification parser follows the OpenAPI notification schema", () {
    expect(
      properties("Notification"),
      containsAll({"id", "kind", "title", "body", "href", "createdAt", "read", "readAt"}),
    );
    final notification = CampusNotification.fromJson({
      "id": "notification-1",
      "kind": "tugas",
      "title": "Tugas baru",
      "body": "Ada tugas baru.",
      "href": null,
      "createdAt": "2026-12-03T08:00:00Z",
      "read": false,
      "readAt": null,
    });
    expect(notification.href, isNull);
    expect(notification.readAt, isNull);
  });

  test("OAuth authorize stays documented with PKCE and the API resource", () {
    final paths = document["paths"] as YamlMap;
    final authorize = (paths["/api/v1/auth/oauth2/authorize"] as YamlMap)["get"] as YamlMap;
    final parameters = (authorize["parameters"] as YamlList)
        .cast<YamlMap>()
        .map((item) => item["name"] as String)
        .toSet();
    expect(
      parameters,
      containsAll({
        "response_type",
        "client_id",
        "redirect_uri",
        "state",
        "code_challenge",
        "code_challenge_method",
        "scope",
        "resource",
      }),
    );
  });
}
