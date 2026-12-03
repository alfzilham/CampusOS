import "package:campusos/features/classes/domain/campus_class.dart";
import "package:flutter_test/flutter_test.dart";

void main() {
  test("demo attendance sessions agree with each course summary", () {
    for (final course in CampusClass.demo.where((item) => item.attendance != null)) {
      final summary = course.attendance!;
      final sessions = course.sessions;
      expect(sessions, hasLength(summary.total), reason: course.code);
      expect(
        sessions.where((session) => session.mark == AttendanceMark.upcoming),
        hasLength(summary.total - summary.held),
        reason: course.code,
      );
      expect(
        sessions.where((session) => session.mark == AttendanceMark.present),
        hasLength(summary.present),
        reason: course.code,
      );
      expect(
        sessions.where((session) => session.mark == AttendanceMark.sick),
        hasLength(summary.sick),
        reason: course.code,
      );
      expect(
        sessions.where((session) => session.mark == AttendanceMark.excused),
        hasLength(summary.excused),
        reason: course.code,
      );
      expect(
        sessions.where((session) => session.mark == AttendanceMark.absent),
        hasLength(summary.absent),
        reason: course.code,
      );
    }
  });

  test("demo course archive and participant data remain fictional and explicit", () {
    expect(CampusClass.demo.where((course) => !course.archived), hasLength(4));
    expect(CampusClass.demo.where((course) => course.archived), hasLength(1));
    expect(CampusClass.demo.every((course) => course.source.contains("demo")), isTrue);
    expect(
      CampusParticipant.demo.every((participant) => participant.studentId.startsWith("000")),
      isTrue,
    );
  });
}
