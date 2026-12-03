import "package:campusos/main.dart" as app;
import "package:flutter_test/flutter_test.dart";
import "package:integration_test/integration_test.dart";

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets("demo user sees today's schedule and semester courses", (tester) async {
    await app.main();
    await tester.pumpAndSettle();

    final demoButton = find.text("Jelajahi demo fiktif");
    await tester.ensureVisible(demoButton);
    await tester.tap(demoButton);
    await tester.pumpAndSettle();

    await tester.tap(find.text("Jadwal").last);
    await tester.pumpAndSettle();
    expect(find.text("2 kelas terjadwal"), findsOneWidget);
    expect(find.text("Pemrograman Dasar"), findsOneWidget);

    await tester.tap(find.text("Semester"));
    await tester.pumpAndSettle();
    expect(find.text("Semester Ganjil 2026/2027"), findsOneWidget);
    expect(find.text("Sistem Basis Data"), findsOneWidget);
  });
}
