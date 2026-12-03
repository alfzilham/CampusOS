import "package:campusos/core/theme/campus_theme.dart";
import "package:campusos/features/auth/presentation/auth_controller.dart";
import "package:campusos/features/rps/domain/rps_catalogue.dart";
import "package:campusos/features/rps/presentation/rps_screen.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:flutter_test/flutter_test.dart";
import "package:material_ui/material_ui.dart";

void main() {
  test("catalogue scopes by semester and searches code or title", () {
    expect(RpsCatalogue.search(termId: "2026-1", query: "if101").single.title, "Pemrograman Dasar");
    expect(RpsCatalogue.search(termId: "2025-2", query: "dasar"), isEmpty);
    expect(RpsCatalogue.search(termId: "2025-2", query: "").single.code, "IF099");
  });

  testWidgets("demo catalogue searches, paginates and applies a semester", (tester) async {
    await tester.pumpWidget(_app(const RpsScreen(), demo: true));
    await tester.pumpAndSettle();

    expect(find.text("Katalog contoh · data fiktif"), findsOneWidget);
    expect(find.text("8 mata kuliah · 2026/2027 Ganjil"), findsOneWidget);
    expect(find.text("Pemrograman Dasar"), findsOneWidget);
    expect(find.text("Bahasa Indonesia Akademik"), findsNothing);
    expect(find.text("Halaman 1 dari 2"), findsOneWidget);
    final nextPage = find.byIcon(Icons.chevron_right);
    await tester.tap(nextPage);
    await tester.pumpAndSettle();
    expect(find.text("Halaman 2 dari 2"), findsOneWidget);
    await tester.dragUntilVisible(
      find.text("Bahasa Indonesia Akademik"),
      find.byType(ListView),
      const Offset(0, -250),
    );
    expect(find.text("Bahasa Indonesia Akademik"), findsOneWidget);

    await tester.drag(find.byType(ListView), const Offset(0, 1000));
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField), "fisika");
    await tester.pumpAndSettle();
    expect(find.text("Fisika Dasar I"), findsOneWidget);
    expect(find.text("1 mata kuliah · 2026/2027 Ganjil"), findsOneWidget);

    await tester.enterText(find.byType(TextField), "qzx-no-match");
    await tester.pumpAndSettle();
    expect(find.text("Mata kuliah tidak ditemukan"), findsOneWidget);

    await tester.enterText(find.byType(TextField), "");
    await tester.tap(find.byType(DropdownButtonFormField<String>));
    await tester.pumpAndSettle();
    await tester.tap(find.text("2025/2026 Genap").last);
    await tester.pumpAndSettle();
    await tester.tap(find.text("Tampilkan data"));
    await tester.pumpAndSettle();
    expect(find.text("1 mata kuliah · 2025/2026 Genap"), findsOneWidget);
    expect(find.text("Pengantar Teknologi Informasi"), findsOneWidget);
  });

  testWidgets("server mode states that the RPS API is unavailable", (tester) async {
    await tester.pumpWidget(_app(const RpsScreen(), demo: false));
    await tester.pumpAndSettle();
    expect(find.text("Katalog RPS belum tersedia"), findsOneWidget);
    expect(find.textContaining("API CampusOS belum menyediakan data RPS"), findsOneWidget);
    expect(find.text("Coba lagi"), findsNothing);
    expect(find.text("Pemrograman Dasar"), findsNothing);
  });

  testWidgets("demo catalogue meets text contrast in light and dark themes", (tester) async {
    for (final theme in [CampusTheme.light(), CampusTheme.dark()]) {
      await tester.pumpWidget(_app(const RpsScreen(), demo: true, theme: theme));
      await tester.pumpAndSettle();
      await expectLater(tester, meetsGuideline(textContrastGuideline));
    }
  });
}

Widget _app(Widget child, {required bool demo, ThemeData? theme}) => ProviderScope(
  overrides: [authControllerProvider.overrideWith(() => _FixedAuthController(demo: demo))],
  child: MaterialApp(
    theme: theme ?? CampusTheme.light(),
    locale: const Locale("id", "ID"),
    supportedLocales: const [Locale("id", "ID")],
    localizationsDelegates: GlobalMaterialLocalizations.delegates,
    home: child,
  ),
);

class _FixedAuthController extends AuthController {
  _FixedAuthController({required this.demo});
  final bool demo;

  @override
  AuthState build() => AuthState(isAuthenticated: true, isDemo: demo);
}
