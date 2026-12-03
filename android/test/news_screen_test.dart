import "package:campusos/core/theme/campus_theme.dart";
import "package:campusos/features/auth/presentation/auth_controller.dart";
import "package:campusos/features/news/domain/news_article.dart";
import "package:campusos/features/news/presentation/news_screen.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:flutter_test/flutter_test.dart";
import "package:material_ui/material_ui.dart";

void main() {
  testWidgets("demo news list leaves campus news empty and labels education articles", (
    tester,
  ) async {
    await tester.pumpWidget(_newsApp(const NewsScreen(), demo: true));
    await tester.pumpAndSettle();

    expect(find.text("Belum ada berita kampus"), findsOneWidget);
    expect(find.text("Kabar pendidikan · contoh demo"), findsOneWidget);
    expect(find.text(NewsArticle.demo.first.title), findsOneWidget);
    expect(find.text(NewsArticle.demo.last.title), findsOneWidget);
    expect(find.textContaining("contoh demo"), findsOneWidget);
  });

  testWidgets("server news screen explains the missing approved source", (tester) async {
    await tester.pumpWidget(_newsApp(const NewsScreen(), demo: false));
    await tester.pumpAndSettle();

    expect(find.text("Sumber berita resmi belum tersedia"), findsOneWidget);
    expect(find.text(NewsArticle.demo.first.title), findsNothing);
  });

  testWidgets("demo article detail shows its example label and localized content", (tester) async {
    for (final theme in [CampusTheme.light(), CampusTheme.dark()]) {
      await tester.pumpWidget(
        _newsApp(NewsDetailScreen(articleId: "b1"), demo: true, theme: theme),
      );
      await tester.pumpAndSettle();

      expect(find.text("ARTIKEL CONTOH · KABAR PENDIDIKAN"), findsOneWidget);
      expect(find.text(NewsArticle.demo.first.title), findsOneWidget);
      expect(find.text("28 November 2026"), findsOneWidget);
      expect(find.text(NewsArticle.demo.first.paragraphs.first), findsOneWidget);
      await expectLater(tester, meetsGuideline(textContrastGuideline));
    }
  });

  testWidgets("missing demo article has a recoverable empty state", (tester) async {
    await tester.pumpWidget(_newsApp(const NewsDetailScreen(articleId: "missing"), demo: true));
    await tester.pumpAndSettle();

    expect(find.text("Berita tidak ditemukan"), findsOneWidget);
    expect(find.text("Kembali ke berita"), findsOneWidget);
  });
}

Widget _newsApp(Widget home, {required bool demo, ThemeData? theme}) => ProviderScope(
  overrides: [
    authControllerProvider.overrideWith(
      () => _FixedAuthController(demo: demo),
    ),
  ],
  child: MaterialApp(
    theme: theme ?? CampusTheme.light(),
    locale: const Locale("id", "ID"),
    supportedLocales: const [Locale("id", "ID")],
    localizationsDelegates: GlobalMaterialLocalizations.delegates,
    home: home,
  ),
);

class _FixedAuthController extends AuthController {
  _FixedAuthController({required this.demo});

  final bool demo;

  @override
  AuthState build() => AuthState(isAuthenticated: true, isDemo: demo);
}
