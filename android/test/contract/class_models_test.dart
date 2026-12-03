import "package:campusos/features/classes/domain/campus_class.dart";
import "package:flutter_test/flutter_test.dart";

void main() {
  test("class parser follows the OpenAPI class and meeting schemas", () {
    final page = CampusClassPage.fromEnvelope({
      "data": [
        {
          "id": "course-internal-1",
          "courseId": "if101",
          "termId": "2026-1",
          "termLabel": "2026/2027 Ganjil",
          "code": "IF101",
          "title": "Pemrograman Dasar",
          "section": "A",
          "sks": 3,
          "archived": false,
          "source": "SIM Kuliah",
          "events": [
            {
              "startsAt": "2026-12-04T01:00:00.000Z",
              "endsAt": "2026-12-04T02:40:00.000Z",
              "room": "Ruang 2.04",
              "kind": "kuliah",
            },
            {
              "startsAt": "2026-12-05T01:00:00.000Z",
              "endsAt": null,
              "room": null,
              "kind": "praktikum",
            },
          ],
        },
      ],
      "meta": {
        "requestId": "00000000-0000-4000-8000-000000000001",
        "pagination": {"page": 1, "limit": 100, "total": 1, "totalPages": 1},
      },
    });

    expect(page.totalPages, 1);
    expect(page.items, hasLength(1));
    final course = page.items.single;
    expect(course.id, "course-internal-1");
    expect(course.courseId, "if101");
    expect(course.termLabel, "2026/2027 Ganjil");
    expect(course.archived, isFalse);
    expect(course.attendance, isNull);
    expect(course.events, hasLength(2));
    expect(course.events.first.room, "Ruang 2.04");
    expect(course.events.last.endsAt, isNull);
  });

  test("class parser rejects missing required event list", () {
    expect(
      () => CampusClass.fromJson({
        "id": "course-1",
        "courseId": "if101",
        "termId": "2026-1",
        "termLabel": "2026/2027 Ganjil",
        "code": "IF101",
        "title": "Pemrograman Dasar",
        "section": "A",
        "sks": 3,
        "archived": false,
        "source": "SIM Kuliah",
      }),
      throwsFormatException,
    );
  });
}
