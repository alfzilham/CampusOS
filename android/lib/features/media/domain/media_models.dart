import "../../../core/network/json.dart";

class MediaFile {
  const MediaFile({
    required this.id,
    required this.name,
    required this.contentType,
    required this.size,
    required this.purpose,
    required this.createdAt,
  });

  final String id;
  final String name;
  final String contentType;
  final int size;
  final String purpose;
  final DateTime createdAt;

  factory MediaFile.fromJson(Map<String, Object?> json) => MediaFile(
    id: jsonString(json, "id"),
    name: jsonString(json, "name"),
    contentType: jsonString(json, "contentType"),
    size: jsonInt(json, "size"),
    purpose: jsonString(json, "purpose"),
    createdAt: jsonDateTime(json, "createdAt"),
  );
}

class MediaDownload {
  const MediaDownload({
    required this.url,
    required this.expiresAt,
    required this.name,
    required this.contentType,
    required this.size,
  });

  final String url;
  final DateTime expiresAt;
  final String name;
  final String contentType;
  final int size;

  factory MediaDownload.fromJson(Map<String, Object?> json) => MediaDownload(
    url: jsonString(json, "url"),
    expiresAt: jsonDateTime(json, "expiresAt"),
    name: jsonString(json, "name"),
    contentType: jsonString(json, "contentType"),
    size: jsonInt(json, "size"),
  );
}
