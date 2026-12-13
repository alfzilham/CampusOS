class Profile {
  const Profile({
    required this.id,
    required this.name,
    required this.email,
    this.username,
    required this.role,
  });

  final String id;
  final String name;
  final String email;
  final String? username;
  final String role;

  factory Profile.fromJson(Map<String, Object?> json) => Profile(
    id: json["id"] as String,
    name: json["name"] as String,
    email: json["email"] as String,
    username: json["username"] as String?,
    role: json["role"] as String,
  );
}

class CampusTask {
  const CampusTask({
    required this.id,
    required this.courseId,
    required this.title,
    required this.instructions,
    required this.category,
    required this.points,
    required this.postedAt,
    required this.dueAt,
    required this.status,
    required this.allowLate,
    required this.source,
  });

  final String id;
  final String courseId;
  final String title;
  final String instructions;
  final String category;
  final int? points;
  final DateTime postedAt;
  final DateTime? dueAt;
  final String status;
  final bool allowLate;
  final String source;

  factory CampusTask.fromJson(Map<String, Object?> json) => CampusTask(
    id: json["id"] as String,
    courseId: json["courseId"] as String,
    title: json["title"] as String,
    instructions: json["instructions"] as String,
    category: json["category"] as String,
    points: json["points"] as int?,
    postedAt: DateTime.parse(json["postedAt"] as String),
    dueAt: json["dueAt"] == null ? null : DateTime.parse(json["dueAt"] as String),
    status: json["status"] as String,
    allowLate: json["allowLate"] as bool,
    source: json["source"] as String,
  );
}

class ScheduleEvent {
  const ScheduleEvent({
    required this.id,
    required this.courseId,
    required this.title,
    required this.kind,
    required this.startsAt,
    required this.endsAt,
    required this.room,
    required this.source,
    required this.courseCode,
    required this.section,
    required this.sks,
  });

  final String id;
  final String courseId;
  final String title;
  final String kind;
  final DateTime startsAt;
  final DateTime? endsAt;
  final String? room;
  final String source;
  final String courseCode;
  final String section;
  final int sks;

  factory ScheduleEvent.fromJson(Map<String, Object?> json) => ScheduleEvent(
    id: json["id"] as String,
    courseId: json["courseId"] as String,
    title: json["title"] as String,
    kind: json["kind"] as String,
    startsAt: DateTime.parse(json["startsAt"] as String),
    endsAt: json["endsAt"] == null ? null : DateTime.parse(json["endsAt"] as String),
    room: json["room"] as String?,
    source: json["source"] as String,
    courseCode: json["courseCode"] as String,
    section: json["section"] as String,
    sks: json["sks"] as int,
  );
}
