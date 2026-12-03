import "package:campusos/main.dart" as app;
import "package:flutter_test/flutter_test.dart";
import "package:integration_test/integration_test.dart";
import "package:material_ui/material_ui.dart";

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets("student demo can browse local changelog notes", (tester) async {
    await app.main();
    await tester.pumpAndSettle();
    final demoButton = find.text("Jelajahi demo fiktif");
    await tester.ensureVisible(demoButton);
    await tester.tap(demoButton);
    await tester.pumpAndSettle();

    await tester.tap(find.text("Lainnya").last);
    await tester.pumpAndSettle();
    final changelogMenu = find.text("Catatan perubahan");
    await tester.dragUntilVisible(
      changelogMenu,
      find.byType(ListView).first,
      const Offset(0, -450),
    );
    await tester.drag(find.byType(ListView).first, const Offset(0, -260));
    await tester.pumpAndSettle();
    await tester.tap(changelogMenu);
    await tester.pumpAndSettle();
    expect(find.textContaining("belum tersinkron dengan GitHub Releases"), findsOneWidget);

    await tester.tap(find.widgetWithText(FilterChip, "Batasan"));
    await tester.pumpAndSettle();
    expect(find.text("Tindakan akademik resmi belum tersedia"), findsOneWidget);
  });
}
