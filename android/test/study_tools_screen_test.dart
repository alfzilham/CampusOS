import "package:campusos/core/theme/campus_theme.dart";
import "package:campusos/features/learning_tools/presentation/study_tools_screen.dart";
import "package:flutter_test/flutter_test.dart";
import "package:go_router/go_router.dart";
import "package:material_ui/material_ui.dart";

void main() {
  testWidgets("hub lists all six offline previews and explains the AI boundary", (tester) async {
    final router = _router();
    await tester.pumpWidget(_app(router));
    await tester.pumpAndSettle();
    expect(
      find.text(
        "Pratinjau statis tersedia offline. AI belum aktif; materi dan data pribadi tidak dikirim.",
      ),
      findsOneWidget,
    );
    for (final title in [
      "Bantu belajar",
      "Kuis",
      "Flashcard",
      "Panduan belajar",
      "Buat gambar",
      "Notebook kelas",
    ]) {
      final tool = find.text(title);
      await tester.dragUntilVisible(
        tool,
        find.byType(ListView),
        const Offset(0, -250),
      );
      expect(tool, findsOneWidget);
    }
    router.dispose();
  });

  testWidgets("flashcards reveal answers and navigate the sample deck", (tester) async {
    final router = _router();
    await tester.pumpWidget(_app(router));
    await tester.pumpAndSettle();
    await tester.tap(find.text("Flashcard"));
    await tester.pumpAndSettle();
    expect(find.text("Gerbang AND"), findsOneWidget);
    await tester.tap(find.textContaining("Istilah · ketuk"));
    await tester.pumpAndSettle();
    expect(find.text("Keluaran 1 hanya jika semua masukan bernilai 1."), findsOneWidget);
    await tester.tap(find.byTooltip("Kartu berikutnya"));
    await tester.pumpAndSettle();
    expect(find.text("Gerbang XOR"), findsOneWidget);
    expect(find.text("Kartu 2 dari 3"), findsOneWidget);
    router.dispose();
  });

  testWidgets("quiz checks answers, calculates a sample score, and can restart", (tester) async {
    final router = _router();
    await tester.pumpWidget(_app(router));
    await tester.pumpAndSettle();
    await tester.tap(find.text("Kuis"));
    await tester.pumpAndSettle();
    await tester.tap(find.text("0"));
    await tester.pumpAndSettle();
    expect(find.text("Benar"), findsOneWidget);
    await tester.tap(find.text("Soal berikutnya"));
    await tester.pumpAndSettle();
    await tester.tap(find.text("OR"));
    await tester.pumpAndSettle();
    expect(find.text("Belum tepat. Jawaban: XOR"), findsOneWidget);
    await tester.tap(find.text("Lihat skor"));
    await tester.pumpAndSettle();
    expect(find.text("Skor contoh: 1 dari 2"), findsOneWidget);
    await tester.tap(find.text("Ulangi kuis contoh"));
    await tester.pumpAndSettle();
    expect(find.text("Soal 1 dari 2"), findsOneWidget);
    router.dispose();
  });

  testWidgets("static guides and sample help, image, and notebook are explicit", (tester) async {
    final router = _router();
    await tester.pumpWidget(_app(router));
    await tester.pumpAndSettle();
    router.go("/app/alat-belajar/bantu");
    await tester.pumpAndSettle();
    expect(find.textContaining("Contoh jawaban ditulis tangan"), findsOneWidget);
    router.go("/app/alat-belajar/panduan");
    await tester.pumpAndSettle();
    expect(find.text("Bab 1. Sistem bilangan biner dan heksadesimal"), findsOneWidget);
    router.go("/app/alat-belajar/gambar");
    await tester.pumpAndSettle();
    expect(find.text("Tidak ada gambar yang dibuat di prototipe."), findsOneWidget);
    router.go("/app/alat-belajar/notebook");
    await tester.pumpAndSettle();
    expect(find.text("Catatan pertemuan 12: peta Karnaugh"), findsOneWidget);
    router.dispose();
  });

  testWidgets("feedback is validated and remains a local simulation", (tester) async {
    final router = _router();
    await tester.pumpWidget(_app(router));
    await tester.pumpAndSettle();
    final list = find.byType(ListView);
    await tester.drag(list, const Offset(0, -700));
    await tester.pumpAndSettle();
    await tester.drag(list, const Offset(0, -700));
    await tester.pumpAndSettle();
    await tester.dragUntilVisible(find.text("Simulasikan masukan"), list, const Offset(0, -300));
    await tester.tap(find.text("Simulasikan masukan"));
    await tester.pumpAndSettle();
    expect(find.text("Tulis masukan minimal 5 karakter."), findsOneWidget);
    await tester.ensureVisible(find.byType(TextField));
    await tester.enterText(find.byType(TextField), "Flashcard untuk istilah baru");
    await tester.ensureVisible(find.text("Simulasikan masukan"));
    await tester.tap(find.text("Simulasikan masukan"));
    await tester.pumpAndSettle();
    expect(find.text("Simulasi selesai. Masukan tidak dikirim atau disimpan."), findsOneWidget);
    router.dispose();
  });

  testWidgets("tool list and quiz meet contrast in light and dark themes", (tester) async {
    for (final theme in [CampusTheme.light(), CampusTheme.dark()]) {
      final router = _router();
      await tester.pumpWidget(_app(router, theme: theme));
      await tester.pumpAndSettle();
      await expectLater(tester, meetsGuideline(textContrastGuideline));
      router.go("/app/alat-belajar/kuis");
      await tester.pumpAndSettle();
      await expectLater(tester, meetsGuideline(textContrastGuideline));
      router.dispose();
    }
  });
}

Widget _app(GoRouter router, {ThemeData? theme}) => MaterialApp.router(
  theme: theme ?? CampusTheme.light(),
  locale: const Locale("id", "ID"),
  supportedLocales: const [Locale("id", "ID")],
  localizationsDelegates: GlobalMaterialLocalizations.delegates,
  routerConfig: router,
);

GoRouter _router() => GoRouter(
  initialLocation: "/app/alat-belajar",
  routes: [
    GoRoute(
      path: "/app/alat-belajar",
      builder: (context, state) => const StudyToolsScreen(),
      routes: [
        GoRoute(
          path: ":toolId",
          builder: (context, state) => StudyToolScreen(
            toolId: state.pathParameters["toolId"]!,
          ),
        ),
      ],
    ),
  ],
);
