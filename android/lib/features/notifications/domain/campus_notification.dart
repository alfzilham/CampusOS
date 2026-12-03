class CampusNotification {
  const CampusNotification({
    required this.id,
    required this.kind,
    required this.title,
    required this.body,
    required this.href,
    required this.createdAt,
    required this.read,
    required this.readAt,
  });

  final String id;
  final String kind;
  final String title;
  final String body;
  final String? href;
  final DateTime createdAt;
  final bool read;
  final DateTime? readAt;

  factory CampusNotification.fromJson(Map<String, Object?> json) {
    final kind = _requiredString(json, "kind");
    final href = json["href"];
    final read = json["read"];
    final readAt = json["readAt"];
    if (!const {"tugas", "kelas", "absensi"}.contains(kind) ||
        (href != null && href is! String) ||
        read is! bool ||
        (readAt != null && readAt is! String)) {
      throw const FormatException("Notification record is invalid.");
    }
    return CampusNotification(
      id: _requiredString(json, "id"),
      kind: kind,
      title: _requiredString(json, "title"),
      body: _requiredString(json, "body"),
      href: href as String?,
      createdAt: DateTime.parse(_requiredString(json, "createdAt")),
      read: read,
      readAt: readAt == null ? null : DateTime.parse(readAt as String),
    );
  }

  CampusNotification copyWith({bool? read, DateTime? readAt}) => CampusNotification(
    id: id,
    kind: kind,
    title: title,
    body: body,
    href: href,
    createdAt: createdAt,
    read: read ?? this.read,
    readAt: readAt ?? this.readAt,
  );

  static String _requiredString(Map<String, Object?> json, String key) {
    final value = json[key];
    if (value is! String) throw FormatException("Notification $key is invalid.");
    return value;
  }
}

class NotificationPage {
  const NotificationPage({
    required this.items,
    required this.page,
    required this.totalPages,
    required this.total,
  });

  final List<CampusNotification> items;
  final int page;
  final int totalPages;
  final int total;

  factory NotificationPage.fromEnvelope(Map<String, Object?> envelope) {
    final data = envelope["data"];
    final meta = envelope["meta"];
    if (data is! List || meta is! Map) {
      throw const FormatException("Notification envelope is invalid.");
    }
    final pagination = meta["pagination"];
    if (pagination is! Map) throw const FormatException("Notification pagination is missing.");
    final values = pagination.map((key, value) => MapEntry(key.toString(), value));
    int number(String key) {
      final value = values[key];
      if (value is! int) throw FormatException("Notification pagination $key is invalid.");
      return value;
    }

    return NotificationPage(
      items: data
          .map((item) {
            if (item is! Map) throw const FormatException("Notification record is invalid.");
            return CampusNotification.fromJson(
              item.map((key, value) => MapEntry(key.toString(), value)),
            );
          })
          .toList(growable: false),
      page: number("page"),
      total: number("total"),
      totalPages: number("totalPages"),
    );
  }
}

class NotificationReadState {
  const NotificationReadState({required this.id, required this.read, required this.readAt});

  final String id;
  final bool read;
  final DateTime? readAt;

  factory NotificationReadState.fromJson(Map<String, Object?> json) {
    final id = json["id"];
    final read = json["read"];
    final readAt = json["readAt"];
    if (id is! String || read is! bool || (readAt != null && readAt is! String)) {
      throw const FormatException("Notification read state is invalid.");
    }
    return NotificationReadState(
      id: id,
      read: read,
      readAt: readAt == null ? null : DateTime.parse(readAt as String),
    );
  }
}

const notificationPageSize = 20;

class NotificationQuery {
  const NotificationQuery({required this.page, required this.unreadOnly});

  final int page;
  final bool unreadOnly;

  @override
  bool operator ==(Object other) =>
      other is NotificationQuery && other.page == page && other.unreadOnly == unreadOnly;

  @override
  int get hashCode => Object.hash(page, unreadOnly);
}

String? safeNotificationLocation(String? value) {
  if (value == null ||
      (value != "/app" && !value.startsWith("/app/")) ||
      value.startsWith("//") ||
      value.contains("\\") ||
      value.contains("\u0000") ||
      value.contains("\r") ||
      value.contains("\n")) {
    return null;
  }
  final path = Uri.tryParse(value);
  if (path == null || path.hasAuthority || path.hasScheme || path.pathSegments.contains("..")) {
    return null;
  }
  const destinations = {
    "jadwal",
    "kalender",
    "absensi",
    "kelas",
    "tugas",
    "berita",
    "profil",
    "pengaturan",
    "notifikasi",
  };
  if (path.path == "/app") return value;
  if (path.pathSegments.length < 2 || !destinations.contains(path.pathSegments[1])) return null;
  return value;
}
