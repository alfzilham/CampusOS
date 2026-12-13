import "package:campusos/core/theme/campus_theme.dart";
import "package:campusos/features/explore/presentation/explore_screen.dart";
import "package:flutter_test/flutter_test.dart";
import "package:material_ui/material_ui.dart";

void main() {
  testWidgets("explore screen states that the catalogue is unavailable", (tester) async {
    await tester.pumpWidget(MaterialApp(theme: CampusTheme.light(), home: const ExploreScreen()));

    expect(find.text("Katalog aktif belum tersedia"), findsOneWidget);
  });
}
