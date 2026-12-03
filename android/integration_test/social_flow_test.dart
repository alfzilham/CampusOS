import "package:campusos/main.dart" as app;
import "package:flutter_test/flutter_test.dart";
import "package:integration_test/integration_test.dart";
import "package:material_ui/material_ui.dart";

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets("demo student sees no unverified social links", (tester) async {
    await app.main();
    await tester.pumpAndSettle();
    final demoButton = find.text("Jelajahi demo fiktif");
    await tester.ensureVisible(demoButton);
    await tester.tap(demoButton);
    await tester.pumpAndSettle();

    await tester.tap(find.text("Lainnya").last);
    await tester.pumpAndSettle();
    final socialMenu = find.text("Sosial");
    await tester.dragUntilVisible(
      socialMenu,
      find.byType(ListView).first,
      const Offset(0, -450),
    );
    await tester.tap(socialMenu);
    await tester.pumpAndSettle();
    expect(find.text("Belum ada tautan sosial resmi"), findsOneWidget);
    expect(find.text("Instagram"), findsNothing);
    expect(find.textContaining("http"), findsNothing);
  });
}
