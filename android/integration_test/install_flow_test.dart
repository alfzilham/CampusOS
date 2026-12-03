import "package:campusos/main.dart" as app;
import "package:flutter_test/flutter_test.dart";
import "package:integration_test/integration_test.dart";
import "package:material_ui/material_ui.dart";

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets("demo student can open installation guidance", (tester) async {
    await app.main();
    await tester.pumpAndSettle();
    final demoButton = find.text("Jelajahi demo fiktif");
    await tester.ensureVisible(demoButton);
    await tester.tap(demoButton);
    await tester.pumpAndSettle();

    await tester.tap(find.text("Lainnya").last);
    await tester.pumpAndSettle();
    final installMenu = find.text("Pasang aplikasi");
    await tester.dragUntilVisible(
      installMenu,
      find.byType(ListView).first,
      const Offset(0, -450),
    );
    await tester.tap(installMenu);
    await tester.pumpAndSettle();
    expect(find.text("Aplikasi Android aktif"), findsOneWidget);
    expect(find.text("Pasang versi web di Android"), findsOneWidget);
  });
}
