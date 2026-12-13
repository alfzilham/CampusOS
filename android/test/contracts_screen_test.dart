import "package:campusos/core/theme/campus_theme.dart";
import "package:campusos/features/classes/data/classes_repository.dart";
import "package:campusos/features/contracts/presentation/contracts_screen.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:flutter_test/flutter_test.dart";
import "package:material_ui/material_ui.dart";

void main() {
  testWidgets("contract screen asks for a class when none is available", (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [classCatalogProvider.overrideWith((ref, archived) async => const [])],
        child: MaterialApp(theme: CampusTheme.light(), home: const ContractsScreen()),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text("Belum ada kelas"), findsOneWidget);
  });
}
