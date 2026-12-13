import "package:campusos/core/theme/campus_theme.dart";
import "package:campusos/features/media/presentation/media_screen.dart";
import "package:flutter_test/flutter_test.dart";
import "package:material_ui/material_ui.dart";

void main() {
  testWidgets("media screen states that media is unavailable", (tester) async {
    await tester.pumpWidget(MaterialApp(theme: CampusTheme.light(), home: const MediaScreen()));

    expect(find.text("Media belum tersedia"), findsOneWidget);
  });
}
