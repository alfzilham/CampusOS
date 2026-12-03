import "package:campusos/main.dart" as app;
import "package:flutter_test/flutter_test.dart";
import "package:integration_test/integration_test.dart";
import "package:material_ui/material_ui.dart";

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets("student demo can find offline assistant access guidance", (tester) async {
    await app.main();
    await tester.pumpAndSettle();
    final demoButton = find.text("Jelajahi demo fiktif");
    await tester.ensureVisible(demoButton);
    await tester.tap(demoButton);
    await tester.pumpAndSettle();

    await tester.tap(find.text("Lainnya").last);
    await tester.pumpAndSettle();
    final docsMenu = find.text("Dokumentasi");
    await tester.dragUntilVisible(docsMenu, find.byType(ListView).first, const Offset(0, -450));
    await tester.tap(docsMenu);
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField), "Asisten lab");
    await tester.pumpAndSettle();
    await tester.tap(find.text("Fitur Asisten lab"));
    await tester.pumpAndSettle();
    expect(find.textContaining("hanya untuk akun dengan peran Asisten lab"), findsOneWidget);
  });
}
