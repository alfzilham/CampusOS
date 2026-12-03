import "package:campusos/core/theme/campus_theme.dart";
import "package:campusos/features/changelog/presentation/changelog_screen.dart";
import "package:flutter_test/flutter_test.dart";
import "package:material_ui/material_ui.dart";

void main() {
  testWidgets("changelog filters categories and searches changes", (tester) async {
    await tester.pumpWidget(_app());
    await tester.pumpAndSettle();

    expect(find.text("Tersimpan di perangkat"), findsOneWidget);
    expect(find.text("Ruang akademik dalam satu aplikasi"), findsOneWidget);
    await tester.tap(find.widgetWithText(FilterChip, "Akses"));
    await tester.pumpAndSettle();
    expect(find.text("Tampilan mengikuti peran akun"), findsOneWidget);
    expect(find.text("Ruang akademik dalam satu aplikasi"), findsNothing);

    await tester.tap(find.widgetWithText(FilterChip, "Semua"));
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField), "GitHub Releases");
    await tester.pumpAndSettle();
    expect(find.text("Catatan ini belum terhubung ke GitHub Releases"), findsOneWidget);
    expect(find.text("Ruang akademik dalam satu aplikasi"), findsNothing);
  });

  testWidgets("empty changelog search can clear search and category", (tester) async {
    await tester.pumpWidget(_app());
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField), "tidak-ada-perubahan-ini");
    await tester.pumpAndSettle();
    expect(find.text("Tidak ada perubahan yang cocok"), findsOneWidget);
    await tester.tap(find.text("Hapus pencarian dan filter"));
    await tester.pumpAndSettle();
    expect(find.text("Tidak ada perubahan yang cocok"), findsNothing);
  });

  testWidgets("changelog meets contrast in light and dark themes", (tester) async {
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
  home: const ChangelogScreen(),
);
