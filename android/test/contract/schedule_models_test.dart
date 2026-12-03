import "package:campusos/features/schedule/domain/schedule_models.dart";
import "package:flutter_test/flutter_test.dart";

void main() {
  test("schedule term parser preserves active term fields", () {
    final term = ScheduleTerm.fromJson({
      "id": "term-1",
      "label": "Semester Ganjil",
      "active": true,
    });

    expect(term.id, "term-1");
    expect(term.label, "Semester Ganjil");
    expect(term.active, isTrue);
  });

  test("course parser accepts the documented meeting fields", () {
    final course = ScheduleCourse.fromJson({
      "id": "course-1",
      "termId": "term-1",
      "code": "IF101",
      "title": "Pemrograman Dasar",
      "section": "A",
      "sks": 3,
      "events": [
        {"startsAt": "2026-12-03T03:00:00Z", "endsAt": null},
      ],
    });

    expect(course.code, "IF101");
    expect(course.events, hasLength(1));
    expect(course.events.single.endsAt, isNull);
  });
}
