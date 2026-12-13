import "package:campusos/core/theme/campus_theme.dart";
import "package:campusos/features/contracts/presentation/contracts_screen.dart";
import "package:flutter_test/flutter_test.dart";
import "package:material_ui/material_ui.dart";

void main() {
  testWidgets("contract screen states that contracts are unavailable", (tester) async {
    await tester.pumpWidget(
      MaterialApp(theme: CampusTheme.light(), home: const ContractsScreen()),
    );

    expect(find.text("Kontrak kuliah belum tersedia"), findsOneWidget);
  });
}
