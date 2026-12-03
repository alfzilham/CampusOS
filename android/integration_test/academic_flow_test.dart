import "package:campusos/main.dart" as app;
import "package:flutter_test/flutter_test.dart";
import "package:integration_test/integration_test.dart";

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets("demo student opens a MyAcademic shortcut placeholder", (tester) async {
    await app.main();
    await tester.pumpAndSettle();
    final demoButton = find.text("Jelajahi demo fiktif");
    await tester.ensureVisible(demoButton);
    await tester.tap(demoButton);
    await tester.pumpAndSettle();

    await tester.tap(find.text("Lainnya").last);
    await tester.pumpAndSettle();
    final academicMenu = find.text("MyAcademic").last;
    await tester.ensureVisible(academicMenu);
    await tester.tap(academicMenu);
    await tester.pumpAndSettle();
    expect(
      find.text(
        "Pintasan ini hanya metadata. Isi setiap modul belum tersedia dan bukan integrasi resmi kampus.",
      ),
      findsOneWidget,
    );

    final studentCard = find.text("Kartu Mahasiswa");
    await tester.ensureVisible(studentCard);
    await tester.tap(studentCard);
    await tester.pumpAndSettle();
    expect(find.text("Tampilan modul belum tersedia"), findsOneWidget);
    expect(find.text("Kembali ke MyAcademic"), findsOneWidget);
  });
}
