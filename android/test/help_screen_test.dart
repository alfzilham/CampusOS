import "package:campusos/core/theme/campus_theme.dart";
import "package:campusos/features/help/presentation/help_screen.dart";
import "package:flutter_test/flutter_test.dart";
import "package:material_ui/material_ui.dart";

void main() {
  testWidgets("help searches offline FAQs and opens an answer", (tester) async {
    await tester.pumpWidget(_app());
    await tester.pumpAndSettle();

    expect(find.text("Panduan tersedia offline"), findsOneWidget);
    await tester.enterText(find.byType(TextField).first, "absensi");
    await tester.pumpAndSettle();
    expect(find.text("Apakah absensi di CampusOS tercatat resmi?"), findsOneWidget);
    expect(find.text("Apakah CampusOS aplikasi resmi kampus?"), findsNothing);
    await tester.tap(find.text("Apakah absensi di CampusOS tercatat resmi?"));
    await tester.pumpAndSettle();
    expect(find.textContaining("Untuk presensi resmi, gunakan sistem kampus."), findsOneWidget);
  });

  testWidgets("help empty search can be cleared", (tester) async {
    await tester.pumpWidget(_app());
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField).first, "tidak-ada-jawaban-ini");
    await tester.pumpAndSettle();
    expect(find.text("Tidak ada jawaban yang cocok"), findsOneWidget);
    await tester.tap(find.text("Hapus pencarian"));
    await tester.pumpAndSettle();
    expect(find.text("Tidak ada jawaban yang cocok"), findsNothing);
  });

  testWidgets("feedback validates input and stays a local simulation", (tester) async {
    await tester.pumpWidget(_app());
    await tester.pumpAndSettle();
    final list = find.byType(ListView);
    await tester.dragUntilVisible(
      find.text("Kirim masukan (simulasi)"),
      list,
      const Offset(0, -450),
    );
    await tester.tap(find.text("Kirim masukan (simulasi)"));
    await tester.pumpAndSettle();
    expect(find.text("Pilih kategori masukan."), findsOneWidget);
    expect(find.text("Tulis pesan minimal 10 karakter."), findsOneWidget);

    await tester.tap(find.byType(DropdownButtonFormField<String>));
    await tester.pumpAndSettle();
    await tester.tap(find.text("Usulan fitur").last);
    await tester.pumpAndSettle();
    await tester.enterText(
      find.byType(TextField).last,
      "Mohon tambahkan bantuan untuk jadwal kampus.",
    );
    await tester.tap(find.text("Kirim masukan (simulasi)"));
    await tester.pumpAndSettle();
    expect(find.text("Contoh masukan selesai"), findsOneWidget);
    expect(find.textContaining("tidak dikirim ke siapa pun dan tidak disimpan"), findsOneWidget);
    expect(find.text("Mohon tambahkan bantuan untuk jadwal kampus."), findsNothing);
  });

  testWidgets("help screen meets contrast in light and dark themes", (tester) async {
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
  home: const HelpScreen(),
);
