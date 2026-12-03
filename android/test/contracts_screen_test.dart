import "package:campusos/core/theme/campus_theme.dart";
import "package:campusos/features/auth/presentation/auth_controller.dart";
import "package:campusos/features/contracts/domain/course_contract.dart";
import "package:campusos/features/contracts/presentation/contracts_screen.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:flutter_test/flutter_test.dart";
import "package:material_ui/material_ui.dart";

void main() {
  test("contract catalogue scopes semesters and matches code/title", () {
    expect(
      ContractCatalogue.search(termId: "2026-1", query: "if101").single.title,
      "Pemrograman Dasar",
    );
    expect(ContractCatalogue.search(termId: "2025-2", query: "digital"), isEmpty);
    expect(ContractCatalogue.search(termId: "2025-2", query: "").single.code, "IF099");
    expect(contractDemoCourses.any((course) => course.id == "k7"), isFalse);
  });

  testWidgets("demo catalogue searches, paginates and applies a semester", (tester) async {
    await tester.pumpWidget(_app(const ContractsScreen(), demo: true));
    await tester.pumpAndSettle();
    expect(find.text("Katalog contoh · data fiktif"), findsOneWidget);
    expect(find.text("7 mata kuliah · 2026/2027 Ganjil"), findsOneWidget);
    expect(find.text("Halaman 1 dari 2"), findsOneWidget);

    await tester.tap(find.byTooltip("Halaman berikutnya"));
    await tester.pumpAndSettle();
    await tester.dragUntilVisible(
      find.text("Bahasa Indonesia Akademik"),
      find.byType(ListView),
      const Offset(0, -250),
    );
    expect(find.text("Bahasa Indonesia Akademik"), findsOneWidget);
    await tester.drag(find.byType(ListView), const Offset(0, 1000));
    await tester.pumpAndSettle();

    await tester.enterText(find.byType(TextField), "qzx-no-match");
    await tester.pumpAndSettle();
    expect(find.text("Belum ada kontrak kuliah di semester ini"), findsOneWidget);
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

  testWidgets("details explain that contract fields are unavailable", (tester) async {
    await tester.pumpWidget(_app(const ContractsScreen(), demo: true));
    await tester.pumpAndSettle();
    await tester.tap(find.text("Lihat rincian").first);
    await tester.pumpAndSettle();
    expect(find.text("Rincian kontrak belum tersedia"), findsOneWidget);
    expect(find.text("Capaian pembelajaran"), findsOneWidget);
    expect(find.text("Belum tersedia"), findsNWidgets(contractDetailFields.length));
    expect(find.text("Tutup"), findsOneWidget);
  });

  testWidgets("server mode states the contract API gap without retry", (tester) async {
    await tester.pumpWidget(_app(const ContractsScreen(), demo: false));
    await tester.pumpAndSettle();
    expect(find.text("Data kontrak kuliah belum tersedia"), findsOneWidget);
    expect(
      find.textContaining("API CampusOS belum menyediakan data kontrak kuliah"),
      findsOneWidget,
    );
    expect(find.text("Coba lagi"), findsNothing);
    expect(find.text("Pemrograman Dasar"), findsNothing);
  });

  testWidgets("contract catalogue meets text contrast in light and dark themes", (tester) async {
    for (final theme in [CampusTheme.light(), CampusTheme.dark()]) {
      await tester.pumpWidget(_app(const ContractsScreen(), demo: true, theme: theme));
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
