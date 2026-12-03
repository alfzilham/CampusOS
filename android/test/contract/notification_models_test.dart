import "dart:io";

import "package:campusos/features/auth/data/auth_service.dart";
import "package:campusos/features/notifications/domain/campus_notification.dart";
import "package:flutter_test/flutter_test.dart";
import "package:yaml/yaml.dart";

void main() {
  final document = loadYaml(File("../docs/openapi.yaml").readAsStringSync()) as YamlMap;
  final schemas = (document["components"] as YamlMap)["schemas"] as YamlMap;

  Set<String> properties(String schemaName) =>
      ((schemas[schemaName] as YamlMap)["properties"] as YamlMap).keys.cast<String>().toSet();

  test("notification parser follows the OpenAPI payload and nullable fields", () {
    expect(
      properties("Notification"),
      containsAll({"id", "kind", "title", "body", "href", "createdAt", "read", "readAt"}),
    );
    final notification = CampusNotification.fromJson({
      "id": "notif-1",
      "kind": "tugas",
      "title": "Tugas baru",
      "body": "Instruksi telah diperbarui.",
      "href": "/app/tugas/task-1",
      "createdAt": "2026-12-04T08:00:00Z",
      "read": false,
      "readAt": null,
    });
    expect(notification.href, "/app/tugas/task-1");
    expect(notification.readAt, isNull);
    expect(notification.read, isFalse);

    final noLink = CampusNotification.fromJson({
      "id": "notif-2",
      "kind": "absensi",
      "title": "Rekap tersedia",
      "body": "Presensi diperbarui.",
      "href": null,
      "createdAt": "2026-12-04T08:00:00Z",
      "read": true,
      "readAt": "2026-12-04T08:01:00Z",
    });
    expect(noLink.href, isNull);
    expect(noLink.readAt, DateTime.parse("2026-12-04T08:01:00Z"));

    expect(
      () => CampusNotification.fromJson({
        "id": "notif-3",
        "kind": "unknown",
        "title": "Invalid kind",
        "body": "This value is outside the API enum.",
        "href": null,
        "createdAt": "2026-12-04T08:00:00Z",
        "read": false,
        "readAt": null,
      }),
      throwsFormatException,
    );
  });

  test("notification page reads the documented nested pagination envelope", () {
    final metaSchema = schemas["PaginatedMeta"] as YamlMap;
    final pagination = ((metaSchema["allOf"] as YamlList)[1] as YamlMap)["properties"] as YamlMap;
    final paginationFields = (pagination["pagination"] as YamlMap)["properties"] as YamlMap;
    expect(
      paginationFields.keys.cast<String>().toSet(),
      containsAll({"page", "limit", "total", "totalPages"}),
    );

    final page = NotificationPage.fromEnvelope({
      "data": [
        {
          "id": "notif-1",
          "kind": "kelas",
          "title": "Materi baru",
          "body": "Materi tersedia.",
          "href": "/app/kelas",
          "createdAt": "2026-12-04T08:00:00Z",
          "read": false,
          "readAt": null,
        },
      ],
      "meta": {
        "requestId": "00000000-0000-4000-8000-000000000001",
        "pagination": {"page": 2, "limit": 20, "total": 21, "totalPages": 2},
      },
    });
    expect(page.items.single.kind, "kelas");
    expect(page.page, 2);
    expect(page.total, 21);
    expect(page.totalPages, 2);
  });

  test("read mutation parsers follow the OpenAPI result schemas", () {
    expect(properties("NotificationReadState"), containsAll({"id", "read", "readAt"}));
    expect(properties("NotificationReadAllResult"), contains("updated"));
    final updated = NotificationReadState.fromJson({
      "id": "notif-1",
      "read": true,
      "readAt": "2026-12-04T08:10:00Z",
    });
    expect(updated.read, isTrue);
    expect(updated.readAt, isNotNull);
  });

  test("mobile OAuth requests the documented notification scopes", () {
    final securitySchemes = (document["components"] as YamlMap)["securitySchemes"] as YamlMap;
    final oauth = securitySchemes["OAuthBearer"] as YamlMap;
    final flows = oauth["flows"] as YamlMap;
    final authorizationCode = flows["authorizationCode"] as YamlMap;
    final apiScopes = (authorizationCode["scopes"] as YamlMap).keys.cast<String>().toSet();

    expect(apiScopes, containsAll(AuthService.oauthScopes));
    expect(AuthService.oauthScopes, containsAll({"notifications:read", "notifications:write"}));
  });

  test("deep links accept only known in-app destinations", () {
    expect(safeNotificationLocation("/app/tugas/task-1"), "/app/tugas/task-1");
    expect(safeNotificationLocation("/app/kelas?filter=aktif"), "/app/kelas?filter=aktif");
    expect(safeNotificationLocation("/app"), "/app");
    for (final value in [
      "https://example.com/app",
      "//example.com",
      "/app/unknown",
      "/app/../login",
      "/app\\login",
    ]) {
      expect(safeNotificationLocation(value), isNull, reason: value);
    }
  });
}
