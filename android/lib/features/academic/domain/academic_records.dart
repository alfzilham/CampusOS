Map<String, Object?> asMap(Object? value) {
  if (value is! Map) throw const FormatException("Record server tidak sesuai kontrak API.");
  return value.map((key, item) => MapEntry(key.toString(), item));
}

List<Map<String, Object?>> asMapList(Object? value) {
  if (value is! List) throw const FormatException("Daftar server tidak sesuai kontrak API.");
  return value.map(asMap).toList(growable: false);
}

String asString(Map<String, Object?> json, String key) {
  final value = json[key];
  if (value is! String) throw FormatException("Field $key tidak sesuai kontrak API.");
  return value;
}

String? asStringOrNull(Map<String, Object?> json, String key) => json[key] as String?;

int asInt(Map<String, Object?> json, String key) {
  final value = json[key];
  if (value is! int) throw FormatException("Field $key tidak sesuai kontrak API.");
  return value;
}

int? asIntOrNull(Map<String, Object?> json, String key) => json[key] as int?;

double? asDoubleOrNull(Map<String, Object?> json, String key) {
  final value = json[key];
  if (value == null) return null;
  if (value is num) return value.toDouble();
  throw FormatException("Field $key tidak sesuai kontrak API.");
}

DateTime asDateTime(Map<String, Object?> json, String key) => DateTime.parse(asString(json, key));

DateTime? asDateTimeOrNull(Map<String, Object?> json, String key) {
  final value = json[key];
  return value is String ? DateTime.parse(value) : null;
}

bool asBool(Map<String, Object?> json, String key) {
  final value = json[key];
  if (value is! bool) throw FormatException("Field $key tidak sesuai kontrak API.");
  return value;
}

class StudentCard {
  const StudentCard({
    required this.name,
    required this.npm,
    required this.studyProgram,
    required this.cohort,
    required this.status,
    required this.semesterLabel,
    required this.validUntil,
  });

  final String name;
  final String npm;
  final String studyProgram;
  final int cohort;
  final String status;
  final String? semesterLabel;
  final String? validUntil;

  factory StudentCard.fromJson(Map<String, Object?> json) => StudentCard(
    name: asString(json, "name"),
    npm: asString(json, "npm"),
    studyProgram: asString(json, "studyProgram"),
    cohort: asInt(json, "cohort"),
    status: asString(json, "status"),
    semesterLabel: asStringOrNull(json, "semesterLabel"),
    validUntil: asStringOrNull(json, "validUntil"),
  );
}

class FinanceRecord {
  const FinanceRecord({
    required this.id,
    required this.description,
    required this.amountIdr,
    required this.status,
    required this.dueOn,
    required this.paidOn,
    required this.reference,
    required this.createdAt,
  });

  final String id;
  final String description;
  final int amountIdr;
  final String status;
  final String? dueOn;
  final String? paidOn;
  final String? reference;
  final DateTime createdAt;

  factory FinanceRecord.fromJson(Map<String, Object?> json) => FinanceRecord(
    id: asString(json, "id"),
    description: asString(json, "description"),
    amountIdr: asInt(json, "amountIdr"),
    status: asString(json, "status"),
    dueOn: asStringOrNull(json, "dueOn"),
    paidOn: asStringOrNull(json, "paidOn"),
    reference: asStringOrNull(json, "reference"),
    createdAt: asDateTime(json, "createdAt"),
  );
}

class FinanceData {
  const FinanceData({required this.outstandingIdr, required this.records});

  final int outstandingIdr;
  final List<FinanceRecord> records;

  factory FinanceData.fromJson(Map<String, Object?> json) => FinanceData(
    outstandingIdr: asInt(json, "outstandingIdr"),
    records: asMapList(json["records"]).map(FinanceRecord.fromJson).toList(growable: false),
  );
}

class ClassOfferingSummary {
  const ClassOfferingSummary({
    required this.id,
    required this.semesterId,
    required this.code,
    required this.title,
    required this.section,
    required this.sks,
    required this.lecturerName,
    required this.room,
    required this.enrolledCount,
    required this.archived,
  });

  final String id;
  final String semesterId;
  final String code;
  final String title;
  final String section;
  final int sks;
  final String? lecturerName;
  final String? room;
  final int enrolledCount;
  final bool archived;

  factory ClassOfferingSummary.fromJson(Map<String, Object?> json) => ClassOfferingSummary(
    id: asString(json, "id"),
    semesterId: asString(json, "semesterId"),
    code: asString(json, "code"),
    title: asString(json, "title"),
    section: asString(json, "section"),
    sks: asInt(json, "sks"),
    lecturerName: asStringOrNull(json, "lecturerName"),
    room: asStringOrNull(json, "room"),
    enrolledCount: asInt(json, "enrolledCount"),
    archived: asBool(json, "archived"),
  );
}

class Enrollment {
  const Enrollment({
    required this.id,
    required this.status,
    required this.enrolledAt,
    required this.offering,
  });

  final String id;
  final String status;
  final DateTime enrolledAt;
  final ClassOfferingSummary offering;

  factory Enrollment.fromJson(Map<String, Object?> json) => Enrollment(
    id: asString(json, "id"),
    status: asString(json, "status"),
    enrolledAt: asDateTime(json, "enrolledAt"),
    offering: ClassOfferingSummary.fromJson(asMap(json["offering"])),
  );
}

class Krs {
  const Krs({
    required this.semesterId,
    required this.totalSks,
    required this.maxSks,
    required this.enrollments,
  });

  final String? semesterId;
  final int totalSks;
  final int maxSks;
  final List<Enrollment> enrollments;

  factory Krs.fromJson(Map<String, Object?> json) => Krs(
    semesterId: asStringOrNull(json, "semesterId"),
    totalSks: asInt(json, "totalSks"),
    maxSks: asInt(json, "maxSks"),
    enrollments: asMapList(json["enrollments"]).map(Enrollment.fromJson).toList(growable: false),
  );
}

class KhsItem {
  const KhsItem({
    required this.enrollmentId,
    required this.code,
    required this.title,
    required this.sks,
    required this.score,
    required this.letter,
    required this.points,
  });

  final String enrollmentId;
  final String code;
  final String title;
  final int sks;
  final double? score;
  final String? letter;
  final double? points;

  factory KhsItem.fromJson(Map<String, Object?> json) => KhsItem(
    enrollmentId: asString(json, "enrollmentId"),
    code: asString(json, "code"),
    title: asString(json, "title"),
    sks: asInt(json, "sks"),
    score: asDoubleOrNull(json, "score"),
    letter: asStringOrNull(json, "letter"),
    points: asDoubleOrNull(json, "points"),
  );
}

class KhsSemester {
  const KhsSemester({
    required this.semesterId,
    required this.semesterCode,
    required this.semesterLabel,
    required this.sks,
    required this.ips,
    required this.items,
  });

  final String semesterId;
  final String semesterCode;
  final String semesterLabel;
  final int sks;
  final double? ips;
  final List<KhsItem> items;

  factory KhsSemester.fromJson(Map<String, Object?> json) => KhsSemester(
    semesterId: asString(json, "semesterId"),
    semesterCode: asString(json, "semesterCode"),
    semesterLabel: asString(json, "semesterLabel"),
    sks: asInt(json, "sks"),
    ips: asDoubleOrNull(json, "ips"),
    items: asMapList(json["items"]).map(KhsItem.fromJson).toList(growable: false),
  );
}

class Khs {
  const Khs({required this.semesters, required this.ipk, required this.totalSks});

  final List<KhsSemester> semesters;
  final double? ipk;
  final int totalSks;

  factory Khs.fromJson(Map<String, Object?> json) => Khs(
    semesters: asMapList(json["semesters"]).map(KhsSemester.fromJson).toList(growable: false),
    ipk: asDoubleOrNull(json, "ipk"),
    totalSks: asInt(json, "totalSks"),
  );
}

class RpsWeek {
  const RpsWeek({
    required this.week,
    required this.topic,
    required this.method,
    required this.assessment,
  });

  final int week;
  final String topic;
  final String? method;
  final String? assessment;

  factory RpsWeek.fromJson(Map<String, Object?> json) => RpsWeek(
    week: asInt(json, "week"),
    topic: asString(json, "topic"),
    method: asStringOrNull(json, "method"),
    assessment: asStringOrNull(json, "assessment"),
  );
}

class RpsDocument {
  const RpsDocument({
    required this.offeringId,
    required this.objectives,
    required this.weeks,
    required this.references,
    required this.updatedAt,
  });

  final String offeringId;
  final String objectives;
  final List<RpsWeek> weeks;
  final List<String> references;
  final DateTime updatedAt;

  factory RpsDocument.fromJson(Map<String, Object?> json) {
    final references = json["references"];
    return RpsDocument(
      offeringId: asString(json, "offeringId"),
      objectives: asString(json, "objectives"),
      weeks: asMapList(json["weeks"]).map(RpsWeek.fromJson).toList(growable: false),
      references: references is List
          ? references.whereType<String>().toList(growable: false)
          : const [],
      updatedAt: asDateTime(json, "updatedAt"),
    );
  }
}

class GradingComponent {
  const GradingComponent({required this.component, required this.weightPercent});

  final String component;
  final int weightPercent;

  factory GradingComponent.fromJson(Map<String, Object?> json) => GradingComponent(
    component: asString(json, "component"),
    weightPercent: asInt(json, "weightPercent"),
  );
}

class CourseContract {
  const CourseContract({
    required this.offeringId,
    required this.body,
    required this.grading,
    required this.minAttendancePercent,
    required this.updatedAt,
  });

  final String offeringId;
  final String body;
  final List<GradingComponent> grading;
  final int minAttendancePercent;
  final DateTime updatedAt;

  factory CourseContract.fromJson(Map<String, Object?> json) => CourseContract(
    offeringId: asString(json, "offeringId"),
    body: asString(json, "body"),
    grading: asMapList(json["grading"]).map(GradingComponent.fromJson).toList(growable: false),
    minAttendancePercent: asInt(json, "minAttendancePercent"),
    updatedAt: asDateTime(json, "updatedAt"),
  );
}

class AcademicCalendarEvent {
  const AcademicCalendarEvent({
    required this.id,
    required this.semesterId,
    required this.title,
    required this.kind,
    required this.startsOn,
    required this.endsOn,
  });

  final String id;
  final String? semesterId;
  final String title;
  final String kind;
  final String startsOn;
  final String? endsOn;

  factory AcademicCalendarEvent.fromJson(Map<String, Object?> json) => AcademicCalendarEvent(
    id: asString(json, "id"),
    semesterId: asStringOrNull(json, "semesterId"),
    title: asString(json, "title"),
    kind: asString(json, "kind"),
    startsOn: asString(json, "startsOn"),
    endsOn: asStringOrNull(json, "endsOn"),
  );
}

class Consultation {
  const Consultation({
    required this.id,
    required this.topic,
    required this.message,
    required this.status,
    required this.scheduledAt,
    required this.advisorNote,
    required this.createdAt,
    required this.advisorName,
  });

  final String id;
  final String topic;
  final String message;
  final String status;
  final DateTime? scheduledAt;
  final String? advisorNote;
  final DateTime createdAt;
  final String? advisorName;

  factory Consultation.fromJson(Map<String, Object?> json) => Consultation(
    id: asString(json, "id"),
    topic: asString(json, "topic"),
    message: asString(json, "message"),
    status: asString(json, "status"),
    scheduledAt: asDateTimeOrNull(json, "scheduledAt"),
    advisorNote: asStringOrNull(json, "advisorNote"),
    createdAt: asDateTime(json, "createdAt"),
    advisorName: asStringOrNull(json, "advisorName"),
  );
}

class FinalProjectLog {
  const FinalProjectLog({
    required this.id,
    required this.entryDate,
    required this.summary,
    required this.authorRole,
  });

  final String id;
  final String entryDate;
  final String summary;
  final String authorRole;

  factory FinalProjectLog.fromJson(Map<String, Object?> json) => FinalProjectLog(
    id: asString(json, "id"),
    entryDate: asString(json, "entryDate"),
    summary: asString(json, "summary"),
    authorRole: asString(json, "authorRole"),
  );
}

class FinalProject {
  const FinalProject({
    required this.id,
    required this.title,
    required this.abstract,
    required this.status,
    required this.decisionNote,
    required this.supervisorName,
    required this.createdAt,
    required this.logs,
  });

  final String id;
  final String title;
  final String abstract;
  final String status;
  final String? decisionNote;
  final String? supervisorName;
  final DateTime createdAt;
  final List<FinalProjectLog> logs;

  factory FinalProject.fromJson(Map<String, Object?> json) => FinalProject(
    id: asString(json, "id"),
    title: asString(json, "title"),
    abstract: asString(json, "abstract"),
    status: asString(json, "status"),
    decisionNote: asStringOrNull(json, "decisionNote"),
    supervisorName: asStringOrNull(json, "supervisorName"),
    createdAt: asDateTime(json, "createdAt"),
    logs: asMapList(json["logs"]).map(FinalProjectLog.fromJson).toList(growable: false),
  );
}

class AttendanceRecord {
  const AttendanceRecord({
    required this.sessionId,
    required this.meetingNumber,
    required this.date,
    required this.status,
  });

  final String sessionId;
  final int meetingNumber;
  final String date;
  final String status;

  factory AttendanceRecord.fromJson(Map<String, Object?> json) => AttendanceRecord(
    sessionId: asString(json, "sessionId"),
    meetingNumber: asInt(json, "meetingNumber"),
    date: asString(json, "date"),
    status: asString(json, "status"),
  );
}

class AttendanceSummary {
  const AttendanceSummary({
    required this.offeringId,
    required this.offeringCode,
    required this.offeringTitle,
    required this.sessionsHeld,
    required this.present,
    required this.permitted,
    required this.sick,
    required this.absent,
    required this.percentage,
    required this.records,
  });

  final String offeringId;
  final String offeringCode;
  final String offeringTitle;
  final int sessionsHeld;
  final int present;
  final int permitted;
  final int sick;
  final int absent;
  final double? percentage;
  final List<AttendanceRecord> records;

  factory AttendanceSummary.fromJson(Map<String, Object?> json) {
    final offering = asMap(json["offering"]);
    return AttendanceSummary(
      offeringId: asString(offering, "id"),
      offeringCode: asString(offering, "code"),
      offeringTitle: asString(offering, "title"),
      sessionsHeld: asInt(json, "sessionsHeld"),
      present: asInt(json, "present"),
      permitted: asInt(json, "permitted"),
      sick: asInt(json, "sick"),
      absent: asInt(json, "absent"),
      percentage: asDoubleOrNull(json, "percentage"),
      records: asMapList(json["records"]).map(AttendanceRecord.fromJson).toList(growable: false),
    );
  }
}

class CheckInResult {
  const CheckInResult({
    required this.sessionId,
    required this.offeringId,
    required this.status,
    required this.alreadyChecked,
    required this.markedAt,
  });

  final String sessionId;
  final String offeringId;
  final String status;
  final bool alreadyChecked;
  final DateTime markedAt;

  factory CheckInResult.fromJson(Map<String, Object?> json) => CheckInResult(
    sessionId: asString(json, "sessionId"),
    offeringId: asString(json, "offeringId"),
    status: asString(json, "status"),
    alreadyChecked: asBool(json, "alreadyChecked"),
    markedAt: asDateTime(json, "markedAt"),
  );
}

/// Attendance QR links look like `https://<host>/app/absensi#t=<token>`.
/// Scanners must send the URL-decoded `t` value; a bare token is accepted too.
String? attendanceTokenFrom(String raw) {
  final value = raw.trim();
  if (value.isEmpty) return null;
  final uri = Uri.tryParse(value);
  if (uri != null && uri.fragment.isNotEmpty) {
    final fragment = Uri.splitQueryString(uri.fragment);
    final token = fragment["t"];
    if (token != null && token.isNotEmpty) return token;
  }
  if (value.contains("/") || value.contains("#")) return null;
  return value;
}
