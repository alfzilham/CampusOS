import "package:campusos/main.dart" as app;
import "package:flutter_test/flutter_test.dart";
import "package:integration_test/integration_test.dart";

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets("demo user reads, filters and marks notifications", (tester) async {
    await app.main();
    await tester.pumpAndSettle();

    final demoButton = find.text("Jelajahi demo fiktif");
    await tester.ensureVisible(demoButton);
    await tester.tap(demoButton);
    await tester.pumpAndSettle();

    await tester.tap(find.text("Lainnya").last);
    await tester.pumpAndSettle();
    await tester.tap(find.text("Notifikasi"));
    await tester.pumpAndSettle();
    expect(find.text("Contoh notifikasi · data fiktif"), findsOneWidget);
    expect(find.text("Belum dibaca (2)"), findsOneWidget);

    await tester.tap(find.text("Tugas baru: Algoritma Dasar"));
    await tester.pumpAndSettle();
    expect(find.text("Detail tugas"), findsOneWidget);

    await tester.tap(find.text("Lainnya").last);
    await tester.pumpAndSettle();
    await tester.tap(find.text("Notifikasi"));
    await tester.pumpAndSettle();
    expect(find.text("Belum dibaca (1)"), findsOneWidget);

    await tester.tap(find.byTooltip("Tandai semua dibaca"));
    await tester.pumpAndSettle();
    await tester.tap(find.text("Belum dibaca (0)"));
    await tester.pumpAndSettle();
    expect(find.text("Semua sudah dibaca"), findsOneWidget);
  });
}
