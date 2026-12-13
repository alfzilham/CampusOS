import "package:campusos/core/theme/campus_theme.dart";
import "package:campusos/features/learning_tools/presentation/study_tools_screen.dart";
import "package:flutter_test/flutter_test.dart";
import "package:material_ui/material_ui.dart";

void main() {
  testWidgets("hub states that study tools are unavailable", (tester) async {
    await tester.pumpWidget(
      MaterialApp(theme: CampusTheme.light(), home: const StudyToolsScreen()),
    );

    expect(find.text("Alat belajar belum tersedia"), findsOneWidget);
  });

  testWidgets("tool detail does not show sample material", (tester) async {
    await tester.pumpWidget(
      MaterialApp(
        theme: CampusTheme.light(),
        home: const StudyToolScreen(toolId: "flashcard"),
      ),
    );

    expect(find.text("Alat ini belum tersedia"), findsOneWidget);
    expect(find.text("Flashcard"), findsNothing);
  });

  testWidgets("study tools meet contrast in light and dark themes", (tester) async {
    for (final theme in [CampusTheme.light(), CampusTheme.dark()]) {
      await tester.pumpWidget(
        MaterialApp(theme: theme, home: const StudyToolsScreen()),
      );
      await tester.pumpAndSettle();
      await expectLater(tester, meetsGuideline(textContrastGuideline));
    }
  });
}
