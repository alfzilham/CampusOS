import "../../home/domain/campus_models.dart";

class ScheduleTerm {
  const ScheduleTerm({required this.id, required this.label, required this.active});

  final String id;
  final String label;
  final bool active;

  factory ScheduleTerm.fromJson(Map<String, Object?> json) => ScheduleTerm(
    id: json["id"] as String,
    label: json["label"] as String,
    active: json["active"] as bool,
  );
}

class ScheduleMeeting {
  const ScheduleMeeting({required this.startsAt, required this.endsAt});

  final DateTime startsAt;
  final DateTime? endsAt;

  factory ScheduleMeeting.fromJson(Map<String, Object?> json) => ScheduleMeeting(
    startsAt: DateTime.parse(json["startsAt"] as String),
    endsAt: json["endsAt"] == null ? null : DateTime.parse(json["endsAt"] as String),
  );
}

class ScheduleCourse {
  const ScheduleCourse({
    required this.id,
    required this.termId,
    required this.code,
    required this.title,
    required this.section,
    required this.sks,
    required this.events,
  });

  final String id;
  final String termId;
  final String code;
  final String title;
  final String section;
  final int sks;
  final List<ScheduleMeeting> events;

  factory ScheduleCourse.fromJson(Map<String, Object?> json) {
    final rawEvents = json["events"];
    if (rawEvents is! List) throw const FormatException("Course meeting records invalid.");
    return ScheduleCourse(
      id: json["id"] as String,
      termId: json["termId"] as String,
      code: json["code"] as String,
      title: json["title"] as String,
      section: json["section"] as String,
      sks: json["sks"] as int,
      events: rawEvents
          .map((event) {
            if (event is! Map) throw const FormatException("Course meeting record invalid.");
            return ScheduleMeeting.fromJson(
              event.map((key, value) => MapEntry(key.toString(), value)),
            );
          })
          .toList(growable: false),
    );
  }
}

class ScheduleTodayData {
  const ScheduleTodayData({required this.date, required this.events});

  final DateTime date;
  final List<ScheduleEvent> events;
}
