import "package:campusos/main.dart" as app;
import "package:flutter_test/flutter_test.dart";
import "package:integration_test/integration_test.dart";
import "package:material_ui/material_ui.dart";

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets("student demo can manage local account preferences and sign out", (tester) async {
    await app.main();
    await tester.pumpAndSettle();
    final demoButton = find.text("Jelajahi demo fiktif");
    await tester.ensureVisible(demoButton);
    await tester.tap(demoButton);
    await tester.pumpAndSettle();

    await tester.tap(find.text("Lainnya").last);
    await tester.pumpAndSettle();
    final accountMenu = find.text("Kelola akun");
    await tester.dragUntilVisible(
      accountMenu,
      find.byType(ListView).first,
      const Offset(0, -450),
    );
    await tester.drag(find.byType(ListView).first, const Offset(0, 180));
    await tester.pumpAndSettle();
    await tester.tap(accountMenu);
    await tester.pumpAndSettle();
    expect(find.textContaining("Token sesi disimpan di penyimpanan aman Android."), findsOneWidget);

    final resetButton = find.text("Reset preferensi tampilan");
    await tester.dragUntilVisible(
      resetButton,
      find.byType(ListView).first,
      const Offset(0, -450),
    );
    await tester.tap(resetButton);
    await tester.pumpAndSettle();
    await tester.tap(find.text("Reset"));
    await tester.pumpAndSettle();

    await tester.dragUntilVisible(
      find.text("Keluar dari CampusOS"),
      find.byType(ListView),
      const Offset(0, -350),
    );
    await tester.tap(find.text("Keluar dari CampusOS"));
    await tester.pumpAndSettle();
    expect(find.text("Jelajahi demo fiktif"), findsOneWidget);
  });
}
