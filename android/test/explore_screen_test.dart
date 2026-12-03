import "package:campusos/core/theme/campus_theme.dart";
import "package:campusos/features/auth/presentation/auth_controller.dart";
import "package:campusos/features/explore/domain/explore_course.dart";
import "package:campusos/features/explore/presentation/explore_screen.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:flutter_test/flutter_test.dart";
import "package:material_ui/material_ui.dart";

void main() {
  test("explore search matches course title or provider", () {
    expect(ExploreCatalogue.search("statistika").single.title, "Statistika Terapan");
    expect(ExploreCatalogue.search("mitra contoh"), hasLength(2));
    expect(ExploreCatalogue.search("nothing here"), isEmpty);
  });

  testWidgets("demo catalogue filters courses and shows example details", (tester) async {
    await tester.pumpWidget(_app(const ExploreScreen(), demo: true));
    await tester.pumpAndSettle();
    expect(find.text("Contoh katalog · bukan kelas aktif"), findsOneWidget);
    expect(find.text("Kelas Merdeka · 3"), findsOneWidget);
    await tester.dragUntilVisible(
      find.text("SPADA · 2"),
      find.byType(ListView),
      const Offset(0, -300),
    );
    expect(find.text("SPADA · 2"), findsOneWidget);
    await tester.drag(find.byType(ListView), const Offset(0, 1000));
    await tester.pumpAndSettle();

    await tester.enterText(find.byType(TextField), "statistika");
    await tester.pumpAndSettle();
    expect(find.text("Statistika Terapan"), findsOneWidget);
    expect(find.text("Kalkulus Dasar (SPADA contoh)"), findsNothing);
    await tester.tap(find.text("Lihat detail"));
    await tester.pumpAndSettle();
    expect(find.text("Ini contoh kelas"), findsOneWidget);
    expect(find.textContaining("Pendaftaran tidak dibuat"), findsOneWidget);
    expect(find.text("Mengerti"), findsOneWidget);
  });

  testWidgets("search empty state can be cleared", (tester) async {
    await tester.pumpWidget(_app(const ExploreScreen(), demo: true));
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField), "no matching example");
    await tester.pumpAndSettle();
    expect(find.text("Kelas contoh tidak ditemukan"), findsOneWidget);
    await tester.tap(find.byTooltip("Hapus pencarian"));
    await tester.pumpAndSettle();
    expect(find.text("Dasar Jaringan Komputer"), findsOneWidget);
  });

  testWidgets("server mode reports missing source without demo fallback", (tester) async {
    await tester.pumpWidget(_app(const ExploreScreen(), demo: false));
    await tester.pumpAndSettle();
    expect(find.text("Katalog aktif belum tersedia"), findsOneWidget);
    expect(
      find.textContaining("Sumber kelas Kelas Merdeka dan SPADA belum diputuskan"),
      findsOneWidget,
    );
    expect(find.text("Dasar Jaringan Komputer"), findsNothing);
  });

  testWidgets("explore catalogue meets text contrast in light and dark themes", (tester) async {
    for (final theme in [CampusTheme.light(), CampusTheme.dark()]) {
      await tester.pumpWidget(_app(const ExploreScreen(), demo: true, theme: theme));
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
