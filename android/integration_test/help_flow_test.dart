import "package:campusos/main.dart" as app;
import "package:flutter_test/flutter_test.dart";
import "package:integration_test/integration_test.dart";
import "package:material_ui/material_ui.dart";

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets("student demo can search help and open bundled documentation", (tester) async {
    await app.main();
    await tester.pumpAndSettle();
    final demoButton = find.text("Jelajahi demo fiktif");
    await tester.ensureVisible(demoButton);
    await tester.tap(demoButton);
    await tester.pumpAndSettle();

    await tester.tap(find.text("Lainnya").last);
    await tester.pumpAndSettle();
    final helpMenu = find.text("Bantuan");
    await tester.dragUntilVisible(
      helpMenu,
      find.byType(ListView).first,
      const Offset(0, -450),
    );
    await tester.drag(find.byType(ListView).first, const Offset(0, 180));
    await tester.pumpAndSettle();
    await tester.tap(helpMenu);
    await tester.pumpAndSettle();

    await tester.enterText(find.byType(TextField).first, "absensi");
    await tester.pumpAndSettle();
    await tester.tap(find.text("Apakah absensi di CampusOS tercatat resmi?"));
    await tester.pumpAndSettle();
    expect(find.textContaining("Untuk presensi resmi, gunakan sistem kampus."), findsOneWidget);
    await tester.tap(find.text("Panduan lengkap"));
    await tester.pumpAndSettle();
    expect(find.text("Dokumentasi"), findsOneWidget);
    await tester.tap(find.byIcon(Icons.arrow_back));
    await tester.pumpAndSettle();
    expect(find.text("Bantuan CampusOS"), findsOneWidget);
  });
}
