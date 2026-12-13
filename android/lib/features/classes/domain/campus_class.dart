class CampusClass {
  const CampusClass({
    required this.id,
    required this.courseId,
    required this.code,
    required this.title,
    required this.termId,
    required this.termLabel,
    required this.section,
    required this.credits,
    required this.archived,
    required this.source,
    this.events = const [],
  });

  final String id;
  final String courseId;
  final String code;
  final String title;
  final String termId;
  final String termLabel;
  final String section;
  final int credits;
  final bool archived;
  final String source;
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
