import "package:campusos/features/account/presentation/account_screen.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:flutter_test/flutter_test.dart";
import "package:material_ui/material_ui.dart";

void main() {
  testWidgets("account screen explains local data and disconnected integrations", (tester) async {
    await tester.pumpWidget(
      const ProviderScope(child: MaterialApp(home: AccountScreen())),
    );
    await tester.pumpAndSettle();

    expect(find.text("Kelola akun"), findsOneWidget);
    expect(find.text("SIM Kuliah"), findsOneWidget);
    expect(find.text("EdLink"), findsOneWidget);
    expect(find.text("Google Classroom"), findsOneWidget);
    expect(find.textContaining("Token sesi disimpan di penyimpanan aman Android"), findsOneWidget);
    expect(find.textContaining("CampusOS tidak meminta kata sandi layanan lain"), findsOneWidget);
    await tester.dragUntilVisible(
      find.text("Reset preferensi tampilan"),
      find.byType(ListView),
      const Offset(0, -400),
    );
    expect(find.text("Reset preferensi tampilan"), findsOneWidget);
    await tester.dragUntilVisible(
      find.text("Keluar dari CampusOS"),
      find.byType(ListView),
      const Offset(0, -300),
    );
    expect(find.text("Keluar dari CampusOS"), findsOneWidget);
  });

  testWidgets("reset appearance asks before changing local preferences", (tester) async {
    await tester.pumpWidget(
      const ProviderScope(child: MaterialApp(home: AccountScreen())),
    );
    await tester.pumpAndSettle();
    await tester.dragUntilVisible(
      find.text("Reset preferensi tampilan"),
      find.byType(ListView),
      const Offset(0, -400),
    );
    await tester.tap(find.text("Reset preferensi tampilan"));
    await tester.pumpAndSettle();
    expect(find.text("Reset preferensi tampilan?"), findsOneWidget);
    expect(find.textContaining("Sesi akun dan data lainnya tidak akan dihapus."), findsOneWidget);
    await tester.tap(find.text("Batal"));
    await tester.pumpAndSettle();
    expect(find.text("Reset preferensi tampilan?"), findsNothing);
  });

  testWidgets("account layout fits a compact Android viewport", (tester) async {
    tester.view.physicalSize = const Size(945, 2100);
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    await tester.pumpWidget(
      const ProviderScope(child: MaterialApp(home: AccountScreen())),
    );
    await tester.pumpAndSettle();
    expect(tester.takeException(), isNull);
    await tester.drag(find.byType(ListView), const Offset(0, -500));
    await tester.pumpAndSettle();
    expect(tester.takeException(), isNull);
  });
}
