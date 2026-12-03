import "package:campusos/core/theme/campus_theme.dart";
import "package:campusos/features/documentation/presentation/documentation_screen.dart";
import "package:flutter_test/flutter_test.dart";
import "package:material_ui/material_ui.dart";

void main() {
  testWidgets("documentation lists offline guides and searches their content", (tester) async {
    await tester.pumpWidget(_app());
    await tester.pumpAndSettle();

    expect(find.text("Panduan memakai CampusOS"), findsOneWidget);
    expect(find.text("Masuk dan mode demo"), findsOneWidget);

    await tester.enterText(find.byType(TextField), "penugasan");
    await tester.pumpAndSettle();
    expect(find.text("Fitur Asisten lab"), findsOneWidget);
    expect(find.text("Masuk dan mode demo"), findsNothing);
    await tester.tap(find.text("Fitur Asisten lab"));
    await tester.pumpAndSettle();
    expect(
      find.textContaining("Data penugasan serta presensi asisten belum terhubung"),
      findsOneWidget,
    );
    expect(find.textContaining("https://"), findsNothing);
  });

  testWidgets("documentation empty search result can be cleared", (tester) async {
    await tester.pumpWidget(_app());
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField), "tidak-ada-panduan-ini");
    await tester.pumpAndSettle();
    expect(find.text("Panduan tidak ditemukan"), findsOneWidget);
    await tester.tap(find.byTooltip("Hapus pencarian"));
    await tester.pumpAndSettle();
    expect(find.text("Panduan tidak ditemukan"), findsNothing);
  });

  testWidgets("documentation screen meets contrast in light and dark themes", (tester) async {
    for (final theme in [CampusTheme.light(), CampusTheme.dark()]) {
      await tester.pumpWidget(_app(theme: theme));
      await tester.pumpAndSettle();
      await expectLater(tester, meetsGuideline(textContrastGuideline));
    }
  });
}

Widget _app({ThemeData? theme}) => MaterialApp(
  theme: theme ?? CampusTheme.light(),
  locale: const Locale("id", "ID"),
  supportedLocales: const [Locale("id", "ID")],
  localizationsDelegates: GlobalMaterialLocalizations.delegates,
  home: const DocumentationScreen(),
);
