import "package:campusos/core/theme/campus_theme.dart";
import "package:campusos/features/academic/data/academic_records_repository.dart";
import "package:campusos/features/academic/domain/academic_records.dart";
import "package:campusos/features/chat/data/chat_repository.dart";
import "package:campusos/features/chat/domain/chat_models.dart";
import "package:campusos/features/chat/presentation/chat_screen.dart";
import "package:campusos/features/chat/presentation/chat_thread_screen.dart";
import "package:campusos/features/explore/data/explore_repository.dart";
import "package:campusos/features/explore/presentation/explore_screen.dart";
import "package:campusos/features/home/domain/campus_models.dart";
import "package:campusos/features/media/data/media_repository.dart";
import "package:campusos/features/media/domain/media_models.dart";
import "package:campusos/features/media/presentation/media_screen.dart";
import "package:campusos/features/news/data/news_repository.dart";
import "package:campusos/features/news/domain/news_models.dart";
import "package:campusos/features/news/presentation/news_screen.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:flutter_riverpod/misc.dart" show Override;
import "package:flutter_test/flutter_test.dart";
import "package:intl/date_symbol_data_local.dart";
import "package:material_ui/material_ui.dart";

Widget _app(Widget home, List<Override> overrides) => ProviderScope(
  overrides: overrides,
  child: MaterialApp(
    theme: CampusTheme.light(),
    locale: const Locale("id", "ID"),
    supportedLocales: const [Locale("id", "ID")],
    localizationsDelegates: GlobalMaterialLocalizations.delegates,
    home: home,
  ),
);

final _summary = NewsSummary(
  id: "n1",
  slug: "berita-1",
  title: "Berita Kampus",
  summary: "Ringkasan berita.",
  category: "kampus",
  publishedAt: DateTime.utc(2026, 12, 1),
);

void main() {
  setUpAll(() => initializeDateFormatting("id_ID"));

  testWidgets("news list renders published articles", (tester) async {
    await tester.pumpWidget(
      _app(const NewsScreen(), [
        newsListProvider.overrideWith((ref, query) async => [_summary]),
      ]),
    );
    await tester.pumpAndSettle();

    expect(find.text("Berita Kampus"), findsOneWidget);
    expect(find.text("Kampus"), findsOneWidget);
  });

  testWidgets("news detail renders the plain-text body", (tester) async {
    await tester.pumpWidget(
      _app(const NewsDetailScreen(slug: "berita-1"), [
        newsArticleProvider.overrideWith(
          (ref, slug) async => NewsArticle(
            id: "n1",
            slug: slug,
            title: "Berita Kampus",
            summary: "Ringkasan berita.",
            category: "kampus",
            publishedAt: DateTime.utc(2026, 12, 1),
            body: "Paragraf pertama.\n\nParagraf kedua.",
          ),
        ),
      ]),
    );
    await tester.pumpAndSettle();

    expect(find.text("Paragraf pertama."), findsOneWidget);
    expect(find.text("Paragraf kedua."), findsOneWidget);
  });

  testWidgets("chat list shows conversations with unread counts", (tester) async {
    await tester.pumpWidget(
      _app(const ChatScreen(), [
        conversationsProvider.overrideWith(
          (ref) async => [
            Conversation(
              id: "c1",
              kind: "class",
              title: "IF101 · Pemrograman Dasar",
              subtitle: null,
              unread: 2,
              lastMessageAt: null,
            ),
          ],
        ),
      ]),
    );
    await tester.pumpAndSettle();

    expect(find.text("IF101 · Pemrograman Dasar"), findsOneWidget);
    expect(find.text("Grup kelas"), findsOneWidget);
    expect(find.text("2"), findsOneWidget);
  });

  testWidgets("chat thread shows messages and keeps sending disabled", (tester) async {
    await tester.pumpWidget(
      _app(const ChatThreadScreen(conversationId: "c1"), [
        currentProfileProvider.overrideWith(
          (ref) async => const Profile(
            id: "u1",
            name: "Mahasiswa Uji",
            email: "uji@kampus.ac.id",
            role: "student",
          ),
        ),
        chatMessagesProvider.overrideWith(
          (ref, id) async => [
            ChatMessage(
              id: "m1",
              seq: 1,
              conversationId: id,
              senderId: "u1",
              senderName: "Mahasiswa Uji",
              body: "Halo kelas",
              hidden: false,
              createdAt: DateTime.utc(2026, 12, 1),
            ),
          ],
        ),
      ]),
    );
    await tester.pumpAndSettle();

    expect(find.text("Halo kelas"), findsOneWidget);
    expect(find.textContaining("Masuk lagi untuk memperbarui izin"), findsOneWidget);
    expect(find.text("Tulis pesan"), findsOneWidget);

    await tester.pumpWidget(const SizedBox());
    await tester.pump();
  });

  testWidgets("media lists files and explains the upload limits", (tester) async {
    await tester.pumpWidget(
      _app(const MediaScreen(), [
        mediaListProvider.overrideWith(
          (ref) async => [
            MediaFile(
              id: "md1",
              name: "tugas.pdf",
              contentType: "application/pdf",
              size: 1024,
              purpose: "submission",
              createdAt: DateTime.utc(2026, 12, 1),
            ),
          ],
        ),
      ]),
    );
    await tester.pumpAndSettle();

    expect(find.text("tugas.pdf"), findsOneWidget);
    expect(find.textContaining("Maksimum 4 MiB"), findsOneWidget);
    expect(find.text("Unggah belum aktif"), findsOneWidget);
  });

  testWidgets("explore lists the catalog and keeps joining disabled", (tester) async {
    await tester.pumpWidget(
      _app(const ExploreScreen(), [
        exploreOfferingsProvider.overrideWith(
          (ref, query) async => const [
            ClassOfferingSummary(
              id: "offering-1",
              semesterId: "semester-2026-1",
              code: "IF101",
              title: "Pemrograman Dasar",
              section: "A",
              sks: 3,
              lecturerName: "Dosen Uji",
              room: null,
              enrolledCount: 32,
              archived: false,
            ),
          ],
        ),
      ]),
    );
    await tester.pumpAndSettle();

    expect(find.text("Pemrograman Dasar"), findsOneWidget);
    expect(find.text("Gabung belum aktif"), findsOneWidget);
  });
}
