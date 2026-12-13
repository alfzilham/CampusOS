Map<String, Object?> jsonMap(Object? value) {
  if (value is! Map) throw const FormatException("Record server tidak sesuai kontrak API.");
  return value.map((key, item) => MapEntry(key.toString(), item));
}

List<Map<String, Object?>> jsonMapList(Object? value) {
  if (value is! List) throw const FormatException("Daftar server tidak sesuai kontrak API.");
  return value.map(jsonMap).toList(growable: false);
}

String jsonString(Map<String, Object?> json, String key) {
  final value = json[key];
  if (value is! String) throw FormatException("Field $key tidak sesuai kontrak API.");
  return value;
}

String? jsonStringOrNull(Map<String, Object?> json, String key) => json[key] as String?;

int jsonInt(Map<String, Object?> json, String key) {
  final value = json[key];
  if (value is! int) throw FormatException("Field $key tidak sesuai kontrak API.");
  return value;
}

bool jsonBool(Map<String, Object?> json, String key) {
  final value = json[key];
  if (value is! bool) throw FormatException("Field $key tidak sesuai kontrak API.");
  return value;
}

DateTime jsonDateTime(Map<String, Object?> json, String key) =>
    DateTime.parse(jsonString(json, key));

DateTime? jsonDateTimeOrNull(Map<String, Object?> json, String key) {
  final value = json[key];
  return value is String ? DateTime.parse(value) : null;
}
