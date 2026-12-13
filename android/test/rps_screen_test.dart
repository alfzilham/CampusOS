import "package:campusos/core/theme/campus_theme.dart";
import "package:campusos/features/rps/presentation/rps_screen.dart";
import "package:flutter_test/flutter_test.dart";
import "package:material_ui/material_ui.dart";

void main() {
  testWidgets("RPS screen states that documents are unavailable", (tester) async {
    await tester.pumpWidget(MaterialApp(theme: CampusTheme.light(), home: const RpsScreen()));

    expect(find.text("RPS belum tersedia"), findsOneWidget);
  });
}
