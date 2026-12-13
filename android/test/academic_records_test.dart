import "package:campusos/features/academic/domain/academic_records.dart";
import "package:flutter_test/flutter_test.dart";

void main() {
  test("attendance QR links expose the decoded fragment token", () {
    expect(attendanceTokenFrom("https://campus.test/app/absensi#t=abc123"), "abc123");
    expect(attendanceTokenFrom("https://campus.test/app/absensi#t=a%20b"), "a b");
    expect(attendanceTokenFrom("abc123"), "abc123");
    expect(attendanceTokenFrom("https://campus.test/app/absensi"), isNull);
    expect(attendanceTokenFrom(""), isNull);
  });

  test("student card and finance records follow the documented fields", () {
    final card = StudentCard.fromJson({
      "name": "Mahasiswa Uji",
      "npm": "2300000001",
      "studyProgram": "Teknik Informatika",
      "cohort": 2023,
      "status": "active",
      "semesterLabel": "2026/2027 Ganjil",
      "validUntil": null,
    });
    expect(card.status, "active");
    expect(card.validUntil, isNull);

    final finance = FinanceData.fromJson({
      "outstandingIdr": 1500000,
      "records": [
        {
          "id": "f1",
          "description": "UKT semester ini",
          "amountIdr": 1500000,
          "status": "billed",
          "dueOn": "2026-12-31",
          "paidOn": null,
          "reference": null,
          "createdAt": "2026-12-01T08:00:00Z",
        },
      ],
    });
    expect(finance.outstandingIdr, 1500000);
    expect(finance.records.single.dueOn, "2026-12-31");
    expect(finance.records.single.paidOn, isNull);
  });

  test("KRS reads enrollments with class offering ids", () {
    final krs = Krs.fromJson({
      "semesterId": "semester-2026-1",
      "totalSks": 3,
      "maxSks": 24,
      "enrollments": [
        {
          "id": "enrollment-1",
          "status": "enrolled",
          "enrolledAt": "2026-09-01T08:00:00Z",
          "offering": {
            "id": "offering-1",
            "semesterId": "semester-2026-1",
            "code": "IF101",
            "title": "Pemrograman Dasar",
            "section": "A",
            "sks": 3,
            "lecturerName": "Dosen Uji",
            "room": null,
            "capacity": 40,
            "enrolledCount": 32,
            "archived": false,
            "meetings": <Object?>[],
          },
        },
      ],
    });
    expect(krs.totalSks, 3);
    expect(krs.enrollments.single.offering.id, "offering-1");
    expect(krs.enrollments.single.offering.room, isNull);
  });

  test("KHS keeps nullable scores and computes the documented totals", () {
    final khs = Khs.fromJson({
      "semesters": [
        {
          "semesterId": "semester-2026-1",
          "semesterCode": "2026-1",
          "semesterLabel": "2026/2027 Ganjil",
          "sks": 3,
          "ips": null,
          "items": [
            {
              "enrollmentId": "e1",
              "code": "IF101",
              "title": "Pemrograman Dasar",
              "sks": 3,
              "score": null,
              "letter": null,
              "points": null,
            },
          ],
        },
      ],
      "ipk": null,
      "totalSks": 3,
    });
    expect(khs.ipk, isNull);
    expect(khs.semesters.single.items.single.letter, isNull);
  });

  test("RPS and course contract keep published document fields", () {
    final rps = RpsDocument.fromJson({
      "offeringId": "offering-1",
      "objectives": "Mahasiswa memahami dasar pemrograman.",
      "weeks": [
        {"week": 1, "topic": "Pengantar", "method": "Kuliah", "assessment": null},
      ],
      "references": ["Buku Uji"],
      "updatedAt": "2026-09-01T08:00:00Z",
    });
    expect(rps.weeks.single.week, 1);
    expect(rps.weeks.single.assessment, isNull);

    final contract = CourseContract.fromJson({
      "offeringId": "offering-1",
      "body": "Kontrak perkuliahan semester ini.",
      "grading": [
        {"component": "UAS", "weightPercent": 40},
      ],
      "minAttendancePercent": 75,
      "updatedAt": "2026-09-01T08:00:00Z",
    });
    expect(contract.grading.single.weightPercent, 40);
  });

  test("calendar, consultation and final project parse owner-safe records", () {
    final event = AcademicCalendarEvent.fromJson({
      "id": "c1",
      "semesterId": null,
      "title": "Awal semester",
      "kind": "academic",
      "startsOn": "2026-09-01",
      "endsOn": null,
    });
    expect(event.endsOn, isNull);

    final consultation = Consultation.fromJson({
      "id": "k1",
      "topic": "Rencana studi",
      "message": "Ingin berkonsultasi soal rencana studi.",
      "status": "requested",
      "scheduledAt": null,
      "advisorNote": null,
      "createdAt": "2026-09-01T08:00:00Z",
      "advisorName": null,
    });
    expect(consultation.scheduledAt, isNull);

    final project = FinalProject.fromJson({
      "id": "ta1",
      "title": "Sistem Informasi Kampus",
      "abstract": "Ringkasan proposal tugas akhir.",
      "status": "proposed",
      "decisionNote": null,
      "supervisorName": null,
      "createdAt": "2026-09-01T08:00:00Z",
      "logs": [
        {
          "id": "l1",
          "entryDate": "2026-09-02",
          "summary": "Diskusi awal",
          "authorRole": "student",
        },
      ],
    });
    expect(project.logs.single.authorRole, "student");
  });

  test("attendance summary keeps counts and per-session records", () {
    final summary = AttendanceSummary.fromJson({
      "offering": {"id": "offering-1", "code": "IF101", "title": "Pemrograman Dasar"},
      "sessionsHeld": 2,
      "present": 1,
      "permitted": 0,
      "sick": 1,
      "absent": 0,
      "percentage": 50.0,
      "records": [
        {"sessionId": "s1", "meetingNumber": 1, "date": "2026-09-07", "status": "present"},
        {"sessionId": "s2", "meetingNumber": 2, "date": "2026-09-14", "status": "sick"},
      ],
    });
    expect(summary.offeringId, "offering-1");
    expect(summary.percentage, 50.0);
    expect(summary.records, hasLength(2));
  });
}
