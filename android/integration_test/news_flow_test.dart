import "package:campusos/main.dart" as app;
import "package:flutter_test/flutter_test.dart";
import "package:integration_test/integration_test.dart";

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets("demo user reads an example education article", (tester) async {
    await app.main();
    await tester.pumpAndSettle();

    final demoButton = find.text("Jelajahi demo fiktif");
    await tester.ensureVisible(demoButton);
    await tester.tap(demoButton);
    await tester.pumpAndSettle();

    await tester.tap(find.text("Lainnya").last);
    await tester.pumpAndSettle();
    await tester.tap(find.text("Berita"));
    await tester.pumpAndSettle();
    expect(find.text("Belum ada berita kampus"), findsOneWidget);
    expect(find.text("Kabar pendidikan · contoh demo"), findsOneWidget);

    await tester.tap(find.text("Tips menyusun jadwal belajar mingguan"));
    await tester.pumpAndSettle();
    expect(find.text("ARTIKEL CONTOH · KABAR PENDIDIKAN"), findsOneWidget);
    expect(
      find.text("Tinjau ulang jadwal setiap Minggu malam agar minggu berikutnya lebih tenang."),
      findsOneWidget,
    );
  });
}
