import "package:campusos/features/chat/domain/chat_models.dart";
import "package:campusos/features/media/domain/media_models.dart";
import "package:campusos/features/news/domain/news_models.dart";
import "package:flutter_test/flutter_test.dart";

void main() {
  test("news summary and article keep nullable publication dates", () {
    final summary = NewsSummary.fromJson({
      "id": "n1",
      "slug": "berita-1",
      "title": "Berita Kampus",
      "summary": "Ringkasan berita.",
      "category": "kampus",
      "publishedAt": null,
    });
    expect(summary.publishedAt, isNull);

    final article = NewsArticle.fromJson({
      "id": "n1",
      "slug": "berita-1",
      "title": "Berita Kampus",
      "summary": "Ringkasan berita.",
      "category": "kampus",
      "publishedAt": "2026-12-01T08:00:00Z",
      "body": "Paragraf pertama.\n\nParagraf kedua.",
    });
    expect(article.body.split("\n\n"), hasLength(2));
  });

  test("chat models parse conversations and messages", () {
    final conversation = Conversation.fromJson({
      "id": "c1",
      "kind": "class",
      "title": "IF101 · Pemrograman Dasar",
      "subtitle": null,
      "offeringId": "offering-1",
      "peer": null,
      "last": null,
      "unread": 2,
      "lastMessageAt": null,
    });
    expect(conversation.unread, 2);
    expect(conversation.subtitle, isNull);

    final message = ChatMessage.fromJson({
      "id": "m1",
      "seq": 12,
      "conversationId": "c1",
      "sender": {"id": "u1", "name": "Mahasiswa Uji"},
      "body": null,
      "hidden": true,
      "attachment": null,
      "createdAt": "2026-12-01T08:00:00Z",
    });
    expect(message.seq, 12);
    expect(message.senderId, "u1");
    expect(message.body, isNull);
    expect(message.hidden, isTrue);

    final person = ChatPerson.fromJson({"id": "u2", "name": "Teman", "role": "student"});
    expect(person.role, "student");
  });

  test("media models parse file metadata and signed downloads", () {
    final file = MediaFile.fromJson({
      "id": "md1",
      "name": "tugas.pdf",
      "contentType": "application/pdf",
      "size": 1024,
      "purpose": "submission",
      "createdAt": "2026-12-01T08:00:00Z",
    });
    expect(file.contentType, "application/pdf");
    expect(file.size, 1024);

    final download = MediaDownload.fromJson({
      "url": "https://storage.test/signed",
      "expiresAt": "2026-12-01T08:05:00Z",
      "name": "tugas.pdf",
      "contentType": "application/pdf",
      "size": 1024,
    });
    expect(download.url, "https://storage.test/signed");
  });
}
