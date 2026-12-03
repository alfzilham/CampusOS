import "package:campusos/main.dart" as app;
import "package:flutter_test/flutter_test.dart";
import "package:integration_test/integration_test.dart";
import "package:material_ui/material_ui.dart";

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets("assistant demo sees role-gated menu and sample schedule", (tester) async {
    await app.main();
    await tester.pumpAndSettle();
    final demoButton = find.text("Jelajahi demo Asisten lab");
    await tester.ensureVisible(demoButton);
    await tester.tap(demoButton);
    await tester.pumpAndSettle();

    await tester.tap(find.text("Lainnya").last);
    await tester.pumpAndSettle();
    final assistantSchedule = find.text("Jadwal asisten");
    await tester.dragUntilVisible(
      assistantSchedule,
      find.byType(ListView).first,
      const Offset(0, -450),
    );
    expect(find.text("ASISTEN LAB"), findsOneWidget);
    await tester.tap(assistantSchedule);
    await tester.pumpAndSettle();
    expect(find.text("Praktikum Logika Digital"), findsOneWidget);
  });
}
