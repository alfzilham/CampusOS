import "package:campusos/main.dart" as app;
import "package:flutter_test/flutter_test.dart";
import "package:integration_test/integration_test.dart";
import "package:material_ui/material_ui.dart";

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets("demo student opens a file preview from Media", (tester) async {
    await app.main();
    await tester.pumpAndSettle();
    final demoButton = find.text("Jelajahi demo fiktif");
    await tester.ensureVisible(demoButton);
    await tester.tap(demoButton);
    await tester.pumpAndSettle();

    await tester.tap(find.text("Lainnya").last);
    await tester.pumpAndSettle();
    final moreList = find.byType(ListView).first;
    await tester.drag(moreList, const Offset(0, -500));
    await tester.pumpAndSettle();
    await tester.drag(moreList, const Offset(0, -400));
    await tester.pumpAndSettle();
    await tester.drag(moreList, const Offset(0, -300));
    await tester.pumpAndSettle();
    final mediaMenu = find.text("Media").last;
    await tester.ensureVisible(mediaMenu);
    await tester.tap(mediaMenu);
    await tester.pumpAndSettle();
    expect(find.text("Berkas contoh · tidak tersimpan di server"), findsOneWidget);

    await tester.tap(find.text("laporan-praktikum-4.pdf"));
    await tester.pumpAndSettle();
    expect(find.text("Pratinjau berkas contoh"), findsOneWidget);
    expect(find.text("Unduh"), findsNothing);
  });
}
