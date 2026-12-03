import "../../../core/config/campus_datetime.dart";

enum CampusClassKind { academic, general }

enum AttendanceMark { present, sick, excused, absent, upcoming }

class CampusClass {
  const CampusClass({
    required this.id,
    required this.courseId,
    required this.code,
    required this.title,
    required this.termId,
    required this.termLabel,
    this.kind,
    required this.section,
    required this.credits,
    this.instructor,
    this.method,
    this.room,
    required this.archived,
    required this.source,
    this.attendance,
    this.events = const [],
  });

  final String id;
  final String courseId;
  final String code;
  final String title;
  final String termId;
  final String termLabel;
  final CampusClassKind? kind;
  final String section;
  final int credits;
  final String? instructor;
  final String? method;
  final String? room;
  final bool archived;
  final String source;
  final CampusAttendance? attendance;
  final List<CampusClassEvent> events;

  factory CampusClass.fromJson(Map<String, Object?> json) {
    final rawEvents = json["events"];
    if (rawEvents is! List) throw const FormatException("Class meeting records invalid.");
    return CampusClass(
      id: json["id"] as String,
      courseId: json["courseId"] as String,
      termId: json["termId"] as String,
      termLabel: json["termLabel"] as String,
      code: json["code"] as String,
      title: json["title"] as String,
      section: json["section"] as String,
      credits: json["sks"] as int,
      archived: json["archived"] as bool,
      source: json["source"] as String,
      events: rawEvents
          .map((event) {
            if (event is! Map) throw const FormatException("Class meeting record invalid.");
            return CampusClassEvent.fromJson(
              event.map((key, value) => MapEntry(key.toString(), value)),
            );
          })
          .toList(growable: false),
    );
  }

  static const demo = [
    CampusClass(
      id: "if101",
      courseId: "if101",
      code: "IF101",
      title: "Pemrograman Dasar",
      termId: "2026-1",
      termLabel: "2026/2027 Ganjil",
      kind: CampusClassKind.academic,
      section: "A",
      credits: 3,
      instructor: "Dosen Demo 1",
      method: "Tatap muka",
      room: "Ruang 2.04",
      archived: false,
      source: "SIM Kuliah (demo)",
      attendance: CampusAttendance(
        total: 16,
        held: 13,
        present: 12,
        sick: 0,
        excused: 1,
        absent: 0,
      ),
    ),
    CampusClass(
      id: "if103",
      courseId: "if103",
      code: "IF103",
      title: "Logika Digital",
      termId: "2026-1",
      termLabel: "2026/2027 Ganjil",
      section: "B",
      credits: 3,
      instructor: "Dosen Demo 2",
      method: "Tatap muka",
      room: "Lab Komputer 1",
      archived: false,
      source: "SIM Kuliah (demo)",
      attendance: CampusAttendance(
        total: 16,
        held: 13,
        present: 11,
        sick: 1,
        excused: 0,
        absent: 1,
      ),
    ),
    CampusClass(
      id: "ma101",
      courseId: "ma101",
      code: "MA101",
      title: "Matematika Dasar I",
      termId: "2026-1",
      termLabel: "2026/2027 Ganjil",
      kind: CampusClassKind.academic,
      section: "C",
      credits: 3,
      instructor: "Dosen Demo 3",
      method: "Hybrid",
      room: "Ruang 3.11",
      archived: false,
      source: "EdLink (demo)",
      attendance: CampusAttendance(
        total: 16,
        held: 12,
        present: 12,
        sick: 0,
        excused: 0,
        absent: 0,
      ),
    ),
    CampusClass(
      id: "uk102",
      courseId: "uk102",
      code: "UK102",
      title: "Pendidikan Kewarganegaraan",
      termId: "2026-1",
      termLabel: "2026/2027 Ganjil",
      section: "D",
      credits: 2,
      instructor: "Dosen Demo 4",
      method: "Daring",
      room: null,
      archived: false,
      source: "EdLink (demo)",
      kind: CampusClassKind.general,
      attendance: CampusAttendance(
        total: 14,
        held: 12,
        present: 11,
        sick: 0,
        excused: 1,
        absent: 0,
      ),
    ),
    CampusClass(
      id: "if099",
      courseId: "if099",
      code: "IF099",
      title: "Pengantar Teknologi Informasi",
      termId: "2025-2",
      termLabel: "2025/2026 Genap",
      section: "A",
      credits: 2,
      instructor: "Dosen Demo 5",
      method: "Tatap muka",
      room: null,
      archived: true,
      source: "Classroom (demo)",
      kind: CampusClassKind.academic,
    ),
  ];

  List<CampusAttendanceSession> get sessions {
    final record = attendance;
    if (record == null) return const [];

    final states = switch (id) {
      "if101" => [
        ...List.filled(12, AttendanceMark.present),
        AttendanceMark.excused,
      ],
      "if103" => [
        ...List.filled(11, AttendanceMark.present),
        AttendanceMark.sick,
        AttendanceMark.absent,
      ],
      "ma101" => List.filled(12, AttendanceMark.present),
      "uk102" => [
        ...List.filled(11, AttendanceMark.present),
        AttendanceMark.excused,
      ],
      _ => <AttendanceMark>[],
    };

    final start = CampusDateTime.fromJakarta(year: 2026, month: 9, day: 7, hour: 8);
    return List.generate(record.total, (index) {
      final date = start.add(Duration(days: index * 7));
      final mark = index >= record.held ? AttendanceMark.upcoming : states[index];
      return CampusAttendanceSession(
        number: index + 1,
        date: date,
        topic: "Pertemuan ${index + 1}: materi contoh",
        mark: mark,
      );
    });
  }
}

class CampusClassEvent {
  const CampusClassEvent({
    required this.startsAt,
    required this.endsAt,
    required this.room,
    required this.kind,
  });

  final DateTime startsAt;
  final DateTime? endsAt;
  final String? room;
  final String kind;

  factory CampusClassEvent.fromJson(Map<String, Object?> json) => CampusClassEvent(
    startsAt: DateTime.parse(json["startsAt"] as String),
    endsAt: json["endsAt"] == null ? null : DateTime.parse(json["endsAt"] as String),
    room: json["room"] as String?,
    kind: json["kind"] as String,
  );
}

class CampusClassPage {
  const CampusClassPage({required this.items, required this.totalPages});

  final List<CampusClass> items;
  final int totalPages;

  factory CampusClassPage.fromEnvelope(Map<String, Object?> json) {
    final data = json["data"];
    final meta = json["meta"];
    final pagination = meta is Map ? meta["pagination"] : null;
    if (data is! List || pagination is! Map || pagination["totalPages"] is! num) {
      throw const FormatException("Class page response invalid.");
    }
    return CampusClassPage(
      items: data
          .map((item) {
            if (item is! Map) throw const FormatException("Class record invalid.");
            return CampusClass.fromJson(item.map((key, value) => MapEntry(key.toString(), value)));
          })
          .toList(growable: false),
      totalPages: (pagination["totalPages"] as num).toInt(),
    );
  }
}

class CampusAttendance {
  const CampusAttendance({
    required this.total,
    required this.held,
    required this.present,
    required this.sick,
    required this.excused,
    required this.absent,
  });

  final int total;
  final int held;
  final int present;
  final int sick;
  final int excused;
  final int absent;
}

class CampusAttendanceSession {
  const CampusAttendanceSession({
    required this.number,
    required this.date,
    required this.topic,
    required this.mark,
  });

  final int number;
  final DateTime date;
  final String topic;
  final AttendanceMark mark;
}

class CampusParticipant {
  const CampusParticipant({required this.name, required this.studentId});

  final String name;
  final String studentId;

  static const demo = [
    CampusParticipant(name: "Mahasiswa Demo", studentId: "0000000001"),
    CampusParticipant(name: "Teman Demo 2", studentId: "0000000002"),
    CampusParticipant(
      name: "Teman Demo 3 dengan Nama yang Cukup Panjang untuk Menguji Baris",
      studentId: "0000000003",
    ),
    CampusParticipant(name: "Teman Demo 4", studentId: "0000000004"),
    CampusParticipant(name: "Teman Demo 5", studentId: "0000000005"),
    CampusParticipant(name: "Teman Demo 6", studentId: "0000000006"),
  ];
}
