import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";

import "../../../core/theme/campus_theme.dart";
import "../../../core/widgets/async_panel.dart";
import "../data/academic_records_repository.dart";
import "../domain/academic_records.dart";
import "academic_async.dart";

class AcademicCalendarScreen extends ConsumerWidget {
  const AcademicCalendarScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final value = ref.watch(academicCalendarProvider);
    return Scaffold(
      appBar: AppBar(title: const Text("Kalender Akademik")),
      body: academicAsync(
        value: value,
        onRetry: () => ref.invalidate(academicCalendarProvider),
        errorTitle: "Kalender akademik belum dapat dimuat",
        isEmpty: (events) => events.isEmpty,
        empty: const EmptyPanel(
          title: "Belum ada agenda",
          body: "Tanggal penting semester akan muncul di sini.",
          icon: Icons.calendar_month_outlined,
        ),
        builder: (events) {
          final sorted = [...events]
            ..sort((first, second) => first.startsOn.compareTo(second.startsOn));
          return ListView(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
            children: [
              for (final event in sorted) ...[
                _CalendarCard(event: event),
                const SizedBox(height: 8),
              ],
            ],
          );
        },
      ),
    );
  }
}

class _CalendarCard extends StatelessWidget {
  const _CalendarCard({required this.event});

  final AcademicCalendarEvent event;

  @override
  Widget build(BuildContext context) {
    final muted = Theme.of(context).extension<CampusColors>()!.muted;
    final range = event.endsOn == null
        ? formatDateOnly(event.startsOn)
        : "${formatDateOnly(event.startsOn)} – ${formatDateOnly(event.endsOn!)}";
    return Card(
      child: ListTile(
        minVerticalPadding: 14,
        leading: CircleAvatar(child: Icon(_kindIcon(event.kind))),
        title: Text(event.title),
        subtitle: Text("$range · ${_kindLabel(event.kind)}", style: TextStyle(color: muted)),
      ),
    );
  }
}

IconData _kindIcon(String kind) => switch (kind) {
  "holiday" => Icons.beach_access_outlined,
  "exam" => Icons.quiz_outlined,
  "krs" => Icons.edit_calendar_outlined,
  "academic" => Icons.school_outlined,
  _ => Icons.event_outlined,
};

String _kindLabel(String kind) => switch (kind) {
  "holiday" => "Libur",
  "exam" => "Ujian",
  "krs" => "Masa KRS",
  "academic" => "Akademik",
  _ => "Lainnya",
};
