import "package:campusos/core/theme/campus_theme.dart";
import "package:campusos/features/home/domain/campus_models.dart";
import "package:campusos/features/tasks/data/tasks_repository.dart";
import "package:campusos/features/tasks/domain/task_page.dart";
import "package:campusos/features/tasks/presentation/tasks_screen.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:flutter_test/flutter_test.dart";
import "package:material_ui/material_ui.dart";
import "package:intl/date_symbol_data_local.dart";

void main() {
  for (final (name, theme) in [
    ("light", CampusTheme.light()),
    ("dark", CampusTheme.dark()),
  ]) {
    testWidgets("$name task status badges use the measured semantic colors", (tester) async {
      await initializeDateFormatting("id_ID");
      final baseTask = CampusTask.demo.first;
      final doneTask = CampusTask(
        id: "demo-task-done",
        courseId: baseTask.courseId,
        title: "Tugas selesai",
        instructions: baseTask.instructions,
        category: baseTask.category,
        points: baseTask.points,
        postedAt: baseTask.postedAt,
        dueAt: baseTask.dueAt,
        status: "done",
        allowLate: baseTask.allowLate,
        source: baseTask.source,
      );
      final tasks = [...CampusTask.demo, doneTask];
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            taskPageProvider.overrideWith(
              (ref, query) => TaskPage(
                tasks: tasks,
                pagination: const TaskPagination(page: 1, limit: 20, total: 3, totalPages: 1),
              ),
            ),
          ],
          child: MaterialApp(theme: theme, home: const TasksScreen()),
        ),
      );
      await tester.pumpAndSettle();

      for (final (label, foreground, background) in [
        (
          "Selesai",
          theme.extension<CampusColors>()!.statusDone,
          theme.extension<CampusColors>()!.statusDoneFill,
        ),
        (
          "Ditugaskan",
          theme.extension<CampusColors>()!.statusAssigned,
          theme.extension<CampusColors>()!.statusAssignedFill,
        ),
        (
          "Belum dikumpulkan",
          theme.extension<CampusColors>()!.statusMissing,
          theme.extension<CampusColors>()!.statusMissingFill,
        ),
      ]) {
        final labelFinder = find.text(label).last;
        final text = tester.widget<Text>(labelFinder);
        expect(text.style?.color, foreground, reason: "$name $label foreground");
        final badge = find.ancestor(of: labelFinder, matching: find.byType(Container)).first;
        final decoration = tester.widget<Container>(badge).decoration! as BoxDecoration;
        expect(decoration.color, background, reason: "$name $label background");
      }

      await expectLater(tester, meetsGuideline(textContrastGuideline));
    });
  }
}
