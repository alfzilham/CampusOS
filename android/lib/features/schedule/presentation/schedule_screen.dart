import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:intl/intl.dart";

import "../../../core/config/campus_datetime.dart";
import "../../../core/theme/campus_theme.dart";
import "../../../core/widgets/async_panel.dart";
import "../../home/domain/campus_models.dart";
import "../data/schedule_providers.dart";
import "../domain/schedule_models.dart";

class ScheduleScreen extends ConsumerStatefulWidget {
  const ScheduleScreen({super.key});

  @override
  ConsumerState<ScheduleScreen> createState() => _ScheduleScreenState();
}

class _ScheduleScreenState extends ConsumerState<ScheduleScreen> {
  int _section = 0;

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text("Jadwal")),
    body: Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
          child: SegmentedButton<int>(
            segments: const [
              ButtonSegment(value: 0, label: Text("Hari ini"), icon: Icon(Icons.today_outlined)),
              ButtonSegment(
                value: 1,
                label: Text("Semester"),
                icon: Icon(Icons.calendar_month_outlined),
              ),
            ],
            selected: {_section},
            onSelectionChanged: (selection) => setState(() => _section = selection.first),
          ),
        ),
        Expanded(child: _section == 0 ? const _TodaySchedule() : _SemesterSchedule()),
      ],
    ),
  );
}

class _TodaySchedule extends ConsumerWidget {
  const _TodaySchedule();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(scheduleTodayProvider);
    return state.when(
      loading: () => const Center(child: CircularProgressIndicator()),
      error: (error, _) => AsyncPanel(
        title: "Jadwal belum dapat dimuat",
        body: scheduleErrorMessage(error),
        offline: true,
        onRetry: () => ref.invalidate(scheduleTodayProvider),
      ),
      data: (data) {
        final events = [...data.events]..sort((a, b) => a.startsAt.compareTo(b.startsAt));
        return RefreshIndicator(
          onRefresh: () async => ref.invalidate(scheduleTodayProvider),
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
            children: [
              Text(
                DateFormat("EEEE, d MMMM y", "id_ID").format(data.date),
                style: Theme.of(context).textTheme.titleLarge
                    ?.copyWith(fontWeight: FontWeight.w700),
              ),
              const SizedBox(height: 4),
              Text(
                "${events.length} kelas terjadwal",
                style: TextStyle(color: Theme.of(context).extension<CampusColors>()!.muted),
              ),
              const SizedBox(height: 16),
              if (events.isEmpty)
                const EmptyPanel(
                  title: "Tidak ada kelas hari ini",
                  body: "Jadwal kuliah dan praktikum akan tampil di sini.",
                  icon: Icons.event_available_outlined,
                )
              else
                ...events.map(
                  (event) => Padding(
                    padding: const EdgeInsets.only(bottom: 10),
                    child: ScheduleEventCard(event: event),
                  ),
                ),
            ],
          ),
        );
      },
    );
  }
}

class ScheduleEventCard extends StatelessWidget {
  const ScheduleEventCard({super.key, required this.event});

  final ScheduleEvent event;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).extension<CampusColors>()!;
    final startsAt = CampusDateTime.inJakarta(event.startsAt);
    final endsAt = event.endsAt == null ? null : CampusDateTime.inJakarta(event.endsAt!);
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            SizedBox(
              width: 76,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    DateFormat("HH:mm", "id_ID").format(startsAt),
                    style: Theme.of(context).textTheme.titleMedium
                        ?.copyWith(fontWeight: FontWeight.w700),
                  ),
                  if (endsAt != null) ...[
                    const SizedBox(height: 3),
                    Text(
                      DateFormat("HH:mm", "id_ID").format(endsAt),
                      style: TextStyle(color: colors.muted),
                    ),
                  ],
                ],
              ),
            ),
            Container(
              width: 3,
              height: 66,
              margin: const EdgeInsets.only(right: 14),
              decoration: BoxDecoration(
                color: Theme.of(context).colorScheme.primary,
                borderRadius: BorderRadius.circular(4),
              ),
            ),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    event.title,
                    style: Theme.of(context).textTheme.titleMedium
                        ?.copyWith(fontWeight: FontWeight.w700),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    "${event.courseCode} · Kelas ${event.section}",
                    style: TextStyle(color: colors.muted),
                  ),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      Icon(Icons.location_on_outlined, size: 17, color: colors.muted),
                      const SizedBox(width: 4),
                      Expanded(
                        child: Text(
                          event.room ?? "Ruang belum ditentukan",
                          style: TextStyle(color: colors.muted),
                        ),
                      ),
                      Text(
                        event.kind == "praktikum" ? "Praktikum" : "Kuliah",
                        style: TextStyle(color: colors.muted, fontSize: 12),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _SemesterSchedule extends ConsumerStatefulWidget {
  const _SemesterSchedule();

  @override
  ConsumerState<_SemesterSchedule> createState() => _SemesterScheduleState();
}

class _SemesterScheduleState extends ConsumerState<_SemesterSchedule> {
  String? _selectedTermId;

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(scheduleTermsProvider);
    return state.when(
      loading: () => const Center(child: CircularProgressIndicator()),
      error: (error, _) => AsyncPanel(
        title: "Semester belum dapat dimuat",
        body: scheduleErrorMessage(error),
        offline: true,
        onRetry: () => ref.invalidate(scheduleTermsProvider),
      ),
      data: (terms) {
        if (terms.isEmpty) {
          return const EmptyPanel(
            title: "Belum ada semester",
            body: "Data semester akan tampil setelah tersedia pada akunmu.",
            icon: Icons.calendar_month_outlined,
          );
        }
        final selected =
            terms.where((term) => term.id == _selectedTermId).firstOrNull ??
            terms.where((term) => term.active).firstOrNull ??
            terms.first;
        final courses = ref.watch(scheduleCoursesProvider(selected.id));
        return RefreshIndicator(
          onRefresh: () async {
            ref.invalidate(scheduleTermsProvider);
            ref.invalidate(scheduleCoursesProvider(selected.id));
          },
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
            children: [
              Text("Jadwal per semester", style: Theme.of(context).textTheme.titleLarge),
              const SizedBox(height: 12),
              DropdownButtonFormField<String>(
                initialValue: selected.id,
                decoration: const InputDecoration(
                  labelText: "Pilih semester",
                  prefixIcon: Icon(Icons.date_range_outlined),
                ),
                items: terms
                    .map((term) => DropdownMenuItem(value: term.id, child: Text(term.label)))
                    .toList(),
                onChanged: (termId) => setState(() => _selectedTermId = termId),
              ),
              const SizedBox(height: 16),
              courses.when(
                loading: () => const Padding(
                  padding: EdgeInsets.all(40),
                  child: Center(child: CircularProgressIndicator()),
                ),
                error: (error, _) => AsyncPanel(
                  title: "Mata kuliah belum dapat dimuat",
                  body: scheduleErrorMessage(error),
                  offline: true,
                  onRetry: () => ref.invalidate(scheduleCoursesProvider(selected.id)),
                ),
                data: (items) => items.isEmpty
                    ? const EmptyPanel(
                        title: "Belum ada mata kuliah",
                        body: "Mata kuliah pada semester ini akan tampil di sini.",
                        icon: Icons.menu_book_outlined,
                      )
                    : Column(
                        children: items
                            .map(
                              (course) => Padding(
                                padding: const EdgeInsets.only(bottom: 10),
                                child: _CourseCard(course: course),
                              ),
                            )
                            .toList(),
                      ),
              ),
            ],
          ),
        );
      },
    );
  }
}

class _CourseCard extends StatelessWidget {
  const _CourseCard({required this.course});

  final ScheduleCourse course;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).extension<CampusColors>()!;
    final events = [...course.events]..sort((a, b) => a.startsAt.compareTo(b.startsAt));
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    course.code,
                    style: TextStyle(color: colors.muted, fontWeight: FontWeight.w600),
                  ),
                ),
                Text(
                  "${course.sks} SKS · Kelas ${course.section}",
                  style: TextStyle(color: colors.muted),
                ),
              ],
            ),
            const SizedBox(height: 8),
            Text(
              course.title,
              style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700),
            ),
            if (events.isNotEmpty) ...[
              const Divider(height: 24),
              ...events.map((meeting) {
                final startsAt = CampusDateTime.inJakarta(meeting.startsAt);
                final endsAt = meeting.endsAt == null
                    ? null
                    : CampusDateTime.inJakarta(meeting.endsAt!);
                return Padding(
                  padding: const EdgeInsets.only(bottom: 6),
                  child: Row(
                    children: [
                      Icon(Icons.event_outlined, size: 18, color: colors.muted),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(DateFormat("EEE, d MMM · HH:mm", "id_ID").format(startsAt)),
                      ),
                      if (endsAt != null)
                        Text(
                          DateFormat("HH:mm", "id_ID").format(endsAt),
                          style: TextStyle(color: colors.muted),
                        ),
                    ],
                  ),
                );
              }),
            ] else ...[
              const SizedBox(height: 8),
              Text("Waktu pertemuan belum ditentukan.", style: TextStyle(color: colors.muted)),
            ],
          ],
        ),
      ),
    );
  }
}

String scheduleErrorMessage(Object error) {
  final message = error.toString();
  if (message.contains("SocketException") || message.contains("connection error")) {
    return "Periksa koneksi internet atau pastikan server sedang berjalan.";
  }
  return message;
}
