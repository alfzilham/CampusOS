import "package:campusos/main.dart" as app;
import "package:flutter_test/flutter_test.dart";
import "package:integration_test/integration_test.dart";

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets("demo user opens a task and reads its details", (tester) async {
    await app.main();
    await tester.pumpAndSettle();

    final demoButton = find.text("Jelajahi demo fiktif");
    await tester.ensureVisible(demoButton);
    await tester.tap(demoButton);
    await tester.pumpAndSettle();

    await tester.tap(find.text("Tugas").last);
    await tester.pumpAndSettle();
    expect(find.text("Daftar tugas"), findsOneWidget);
    expect(find.text("Rancangan algoritma pencarian"), findsOneWidget);

    await tester.tap(find.text("Rancangan algoritma pencarian"));
    await tester.pumpAndSettle();
    expect(find.text("Detail tugas"), findsOneWidget);
    expect(find.text("Instruksi"), findsOneWidget);
    expect(find.textContaining("Pengumpulan tugas belum tersedia"), findsOneWidget);
  });
}
