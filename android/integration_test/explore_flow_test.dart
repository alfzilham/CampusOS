import "package:campusos/main.dart" as app;
import "package:flutter_test/flutter_test.dart";
import "package:integration_test/integration_test.dart";
import "package:material_ui/material_ui.dart";

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets("demo student searches Jelajah examples without enrolling", (tester) async {
    await app.main();
    await tester.pumpAndSettle();
    final demoButton = find.text("Jelajahi demo fiktif");
    await tester.ensureVisible(demoButton);
    await tester.tap(demoButton);
    await tester.pumpAndSettle();

    await tester.tap(find.text("Lainnya").last);
    await tester.pumpAndSettle();
    await tester.drag(find.byType(ListView).first, const Offset(0, -450));
    await tester.pumpAndSettle();
    final explore = find.text("Jelajah").last;
    await tester.tap(explore);
    await tester.pumpAndSettle();
    expect(find.text("Contoh katalog · bukan kelas aktif"), findsOneWidget);

    await tester.enterText(find.byType(TextField), "statistika");
    await tester.pumpAndSettle();
    await tester.tap(find.text("Lihat detail"));
    await tester.pumpAndSettle();
    expect(find.textContaining("Pendaftaran tidak dibuat"), findsOneWidget);
  });
}
