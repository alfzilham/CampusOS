import "../../../core/network/json.dart";

class NewsSummary {
  const NewsSummary({
    required this.id,
    required this.slug,
    required this.title,
    required this.summary,
    required this.category,
    required this.publishedAt,
  });

  final String id;
  final String slug;
  final String title;
  final String summary;
  final String category;
  final DateTime? publishedAt;

  factory NewsSummary.fromJson(Map<String, Object?> json) => NewsSummary(
    id: jsonString(json, "id"),
    slug: jsonString(json, "slug"),
    title: jsonString(json, "title"),
    summary: jsonString(json, "summary"),
    category: jsonString(json, "category"),
    publishedAt: jsonDateTimeOrNull(json, "publishedAt"),
  );
}

class NewsArticle {
  const NewsArticle({
    required this.id,
    required this.slug,
    required this.title,
    required this.summary,
    required this.category,
    required this.publishedAt,
    required this.body,
  });

  final String id;
  final String slug;
  final String title;
  final String summary;
  final String category;
  final DateTime? publishedAt;
  final String body;

  factory NewsArticle.fromJson(Map<String, Object?> json) => NewsArticle(
    id: jsonString(json, "id"),
    slug: jsonString(json, "slug"),
    title: jsonString(json, "title"),
    summary: jsonString(json, "summary"),
    category: jsonString(json, "category"),
    publishedAt: jsonDateTimeOrNull(json, "publishedAt"),
    body: jsonString(json, "body"),
  );
}
