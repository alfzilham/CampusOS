import "package:campusos/main.dart" as app;
import "package:flutter_test/flutter_test.dart";
import "package:integration_test/integration_test.dart";

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets("demo student opens contract metadata and unavailable details", (tester) async {
    await app.main();
    await tester.pumpAndSettle();
    final demoButton = find.text("Jelajahi demo fiktif");
    await tester.ensureVisible(demoButton);
    await tester.tap(demoButton);
    await tester.pumpAndSettle();

    await tester.tap(find.text("Lainnya").last);
    await tester.pumpAndSettle();
    await tester.tap(find.text("Kontrak kuliah"));
    await tester.pumpAndSettle();
    expect(find.text("Pemrograman Dasar"), findsOneWidget);
    await tester.tap(find.text("Lihat rincian").first);
    await tester.pumpAndSettle();
    expect(find.text("Rincian kontrak belum tersedia"), findsOneWidget);
    expect(find.text("Belum tersedia"), findsNWidgets(5));
  });
}
