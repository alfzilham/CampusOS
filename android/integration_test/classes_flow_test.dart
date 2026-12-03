import "package:campusos/main.dart" as app;
import "package:flutter_test/flutter_test.dart";
import "package:integration_test/integration_test.dart";

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  testWidgets("demo user browses classes and read-only attendance", (tester) async {
    await app.main();
    await tester.pumpAndSettle();

    final demoButton = find.text("Jelajahi demo fiktif");
    await tester.ensureVisible(demoButton);
    await tester.tap(demoButton);
    await tester.pumpAndSettle();

    await tester.tap(find.text("Kelas").last);
    await tester.pumpAndSettle();
    expect(find.text("Daftar kelas"), findsOneWidget);
    expect(find.text("Pemrograman Dasar"), findsOneWidget);

    await tester.tap(find.text("Pemrograman Dasar"));
    await tester.pumpAndSettle();
    expect(find.text("Detail kelas"), findsOneWidget);

    await tester.ensureVisible(find.text("Info").last);
    await tester.pumpAndSettle();
    await tester.tap(find.text("Info").last);
    await tester.pumpAndSettle();
    expect(find.text("Informasi kelas"), findsOneWidget);

    await tester.tap(find.text("Kelas").last);
    await tester.pumpAndSettle();
    await tester.ensureVisible(find.text("Kelas diarsipkan"));
    await tester.tap(find.text("Kelas diarsipkan").last);
    await tester.pumpAndSettle();
    expect(find.text("Pengantar Teknologi Informasi"), findsOneWidget);

    await tester.tap(find.text("Lainnya").last);
    await tester.pumpAndSettle();
    await tester.tap(find.text("Absensi"));
    await tester.pumpAndSettle();
    expect(find.text("Ringkasan kehadiran per kelas."), findsOneWidget);
  });
}
