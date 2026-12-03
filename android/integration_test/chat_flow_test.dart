import "package:campusos/main.dart" as app;
import "package:flutter_test/flutter_test.dart";
import "package:integration_test/integration_test.dart";
import "package:material_ui/material_ui.dart";

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets("demo student opens a chat and sends a session-only message", (tester) async {
    await app.main();
    await tester.pumpAndSettle();
    final demoButton = find.text("Jelajahi demo fiktif");
    await tester.ensureVisible(demoButton);
    await tester.tap(demoButton);
    await tester.pumpAndSettle();

    await tester.tap(find.text("Lainnya").last);
    await tester.pumpAndSettle();
    await tester.drag(find.byType(ListView).first, const Offset(0, -500));
    await tester.pumpAndSettle();
    await tester.drag(find.byType(ListView).first, const Offset(0, -400));
    await tester.pumpAndSettle();
    final chatMenu = find.text("Obrolan").last;
    await tester.ensureVisible(chatMenu);
    await tester.tap(chatMenu);
    await tester.pumpAndSettle();
    expect(find.text("Contoh obrolan · hanya tersimpan selama sesi demo"), findsOneWidget);

    await tester.tap(find.text("Teman Demo 2"));
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField), "Sampai jumpa di praktikum.");
    await tester.tap(find.byTooltip("Kirim pesan demo"));
    await tester.pumpAndSettle();
    expect(find.text("Sampai jumpa di praktikum."), findsOneWidget);
    expect(find.textContaining("tidak dikirim ke orang sungguhan"), findsOneWidget);
  });
}
