import "package:campusos/main.dart" as app;
import "package:flutter_test/flutter_test.dart";
import "package:integration_test/integration_test.dart";
import "package:material_ui/material_ui.dart";

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets("demo student flips a flashcard in Alat belajar", (tester) async {
    await app.main();
    await tester.pumpAndSettle();
    final demoButton = find.text("Jelajahi demo fiktif");
    await tester.ensureVisible(demoButton);
    await tester.tap(demoButton);
    await tester.pumpAndSettle();

    await tester.tap(find.text("Lainnya").last);
    await tester.pumpAndSettle();
    final toolsMenu = find.text("Alat belajar");
    await tester.dragUntilVisible(
      toolsMenu,
      find.byType(ListView).first,
      const Offset(0, -400),
    );
    await tester.tap(toolsMenu);
    await tester.pumpAndSettle();
    expect(find.textContaining("AI belum aktif"), findsOneWidget);

    final flashcards = find.text("Flashcard");
    await tester.dragUntilVisible(
      flashcards,
      find.byType(ListView).first,
      const Offset(0, -300),
    );
    await tester.tap(flashcards);
    await tester.pumpAndSettle();
    expect(find.text("Gerbang AND"), findsOneWidget);
    await tester.tap(find.textContaining("Istilah · ketuk"));
    await tester.pumpAndSettle();
    expect(find.text("Keluaran 1 hanya jika semua masukan bernilai 1."), findsOneWidget);
    expect(find.textContaining("AI belum aktif"), findsOneWidget);
  });
}
