import "package:campusos/main.dart" as app;
import "package:flutter_test/flutter_test.dart";
import "package:integration_test/integration_test.dart";

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets("demo user checks profile and changes appearance setting", (tester) async {
    await app.main();
    await tester.pumpAndSettle();

    final demoButton = find.text("Jelajahi demo fiktif");
    await tester.ensureVisible(demoButton);
    await tester.tap(demoButton);
    await tester.pumpAndSettle();
    await tester.tap(find.text("Lainnya").last);
    await tester.pumpAndSettle();

    await tester.tap(find.text("Mahasiswa Demo").last);
    await tester.pumpAndSettle();
    expect(find.text("Mahasiswa Demo"), findsOneWidget);
    expect(find.text("mahasiswa.demo@example.test"), findsOneWidget);

    await tester.tap(find.text("Lainnya").last);
    await tester.pumpAndSettle();
    await tester.tap(find.text("Pengaturan"));
    await tester.pumpAndSettle();
    await tester.tap(find.text("Gelap"));
    await tester.pumpAndSettle();
    expect(find.text("CampusOS untuk Android"), findsOneWidget);
  });
}
