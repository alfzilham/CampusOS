import "package:campusos/main.dart" as app;
import "package:flutter_test/flutter_test.dart";
import "package:integration_test/integration_test.dart";
import "package:material_ui/material_ui.dart";

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets("demo student opens and searches the RPS catalogue", (tester) async {
    await app.main();
    await tester.pumpAndSettle();
    final demoButton = find.text("Jelajahi demo fiktif");
    await tester.ensureVisible(demoButton);
    await tester.tap(demoButton);
    await tester.pumpAndSettle();

    await tester.tap(find.text("Lainnya").last);
    await tester.pumpAndSettle();
    await tester.tap(find.text("RPS"));
    await tester.pumpAndSettle();
    expect(find.text("Pemrograman Dasar"), findsOneWidget);
    expect(find.text("Katalog contoh · data fiktif"), findsOneWidget);

    await tester.enterText(find.byType(TextField), "IF101");
    await tester.pumpAndSettle();
    expect(find.text("Pemrograman Dasar"), findsOneWidget);
    expect(find.text("Logika Digital"), findsNothing);
  });
}
