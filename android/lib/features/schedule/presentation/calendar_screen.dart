import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:intl/intl.dart";

import "../../../core/config/campus_datetime.dart";
import "../../../core/theme/campus_theme.dart";
import "../../../core/widgets/async_panel.dart";
import "../../home/domain/campus_models.dart";
import "../data/schedule_providers.dart";
import "schedule_screen.dart";

class CalendarScreen extends ConsumerStatefulWidget {
  const CalendarScreen({super.key});

  @override
  ConsumerState<CalendarScreen> createState() => _CalendarScreenState();
}

class _CalendarScreenState extends ConsumerState<CalendarScreen> {
  late DateTime _weekStart;
  late DateTime _selectedDay;

  @override
  void initState() {
    super.initState();
    final today = CampusDateTime.now();
    _selectedDay = DateTime.utc(today.year, today.month, today.day);
    _weekStart = _monday(_selectedDay);
  }

  @override
  Widget build(BuildContext context) {
    final state = ref.watch(scheduleWeekEventsProvider(_weekStart));
    return Scaffold(
      appBar: AppBar(title: const Text("Kalender")),
      body: state.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, _) => AsyncPanel(
          title: "Kalender belum dapat dimuat",
          body: scheduleErrorMessage(error),
          offline: true,
          onRetry: () => ref.invalidate(scheduleWeekEventsProvider(_weekStart)),
        ),
        data: (events) => RefreshIndicator(
          onRefresh: () async => ref.invalidate(scheduleWeekEventsProvider(_weekStart)),
          child: ListView(
            padding: const EdgeInsets.fromLTRB(12, 8, 12, 24),
            children: [
              _WeekHeader(
                weekStart: _weekStart,
                onPrevious: () => _changeWeek(-1),
                onNext: () => _changeWeek(1),
                onToday: _goToday,
              ),
              const SizedBox(height: 12),
              _WeekStrip(
                weekStart: _weekStart,
                selectedDay: _selectedDay,
                events: events,
                onSelect: (day) => setState(() => _selectedDay = day),
              ),
              const SizedBox(height: 24),
              Text(
                DateFormat("EEEE, d MMMM", "id_ID").format(_selectedDay),
                style: Theme.of(context).textTheme.titleLarge
                    ?.copyWith(fontWeight: FontWeight.w700),
              ),
              const SizedBox(height: 10),
              ..._eventsForDay(events).map(
                (event) => Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: ScheduleEventCard(event: event),
                ),
              ),
              if (_eventsForDay(events).isEmpty)
                const EmptyPanel(
                  title: "Tidak ada agenda",
                  body: "Belum ada jadwal pada tanggal ini.",
                  icon: Icons.event_available_outlined,
                ),
            ],
          ),
        ),
      ),
    );
  }

  List<ScheduleEvent> _eventsForDay(List<ScheduleEvent> events) => events.where((event) {
    final local = CampusDateTime.inJakarta(event.startsAt);
    return local.year == _selectedDay.year &&
        local.month == _selectedDay.month &&
        local.day == _selectedDay.day;
  }).toList()..sort((a, b) => a.startsAt.compareTo(b.startsAt));

  void _changeWeek(int offset) {
    setState(() {
      _weekStart = _weekStart.add(Duration(days: 7 * offset));
      _selectedDay = _selectedDay.add(Duration(days: 7 * offset));
    });
  }

  void _goToday() {
    final today = CampusDateTime.now();
    _selectedDay = DateTime.utc(today.year, today.month, today.day);
    setState(() => _weekStart = _monday(_selectedDay));
  }

  DateTime _monday(DateTime day) => DateTime.utc(
    day.year,
    day.month,
    day.day - day.weekday + DateTime.monday,
  );
}

class _WeekHeader extends StatelessWidget {
  const _WeekHeader({
    required this.weekStart,
    required this.onPrevious,
    required this.onNext,
    required this.onToday,
  });

  final DateTime weekStart;
  final VoidCallback onPrevious;
  final VoidCallback onNext;
  final VoidCallback onToday;

  @override
  Widget build(BuildContext context) {
    final weekEnd = weekStart.add(const Duration(days: 6));
    final range =
        "${DateFormat("d MMM", "id_ID").format(weekStart)}–${DateFormat("d MMM", "id_ID").format(weekEnd)}";
    final yearLabel = weekStart.year == weekEnd.year
        ? "${weekStart.year}"
        : "${weekStart.year}–${weekEnd.year}";
    return Row(
      children: [
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                range,
                style: Theme.of(context).textTheme.titleLarge
                    ?.copyWith(fontWeight: FontWeight.w700),
              ),
              Text(yearLabel, style: Theme.of(context).textTheme.labelMedium),
            ],
          ),
        ),
        IconButton(
          tooltip: "Minggu sebelumnya",
          onPressed: onPrevious,
          icon: const Icon(Icons.chevron_left),
        ),
        IconButton(
          tooltip: "Minggu berikutnya",
          onPressed: onNext,
          icon: const Icon(Icons.chevron_right),
        ),
        TextButton(onPressed: onToday, child: const Text("Hari ini")),
      ],
    );
  }
}

class _WeekStrip extends StatelessWidget {
  const _WeekStrip({
    required this.weekStart,
    required this.selectedDay,
    required this.events,
    required this.onSelect,
  });

  final DateTime weekStart;
  final DateTime selectedDay;
  final List<ScheduleEvent> events;
  final ValueChanged<DateTime> onSelect;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).extension<CampusColors>()!;
    return Row(
      children: List.generate(7, (offset) {
        final day = weekStart.add(Duration(days: offset));
        final selected = _sameDate(day, selectedDay);
        final hasEvents = events.any((event) {
          final local = CampusDateTime.inJakarta(event.startsAt);
          return local.year == day.year && local.month == day.month && local.day == day.day;
        });
        return Expanded(
          child: Semantics(
            button: true,
            selected: selected,
            label: DateFormat("EEEE, d MMMM y", "id_ID").format(day),
            child: InkWell(
              key: ValueKey("calendar-day-${day.year}-${day.month}-${day.day}"),
              borderRadius: BorderRadius.circular(14),
              onTap: () => onSelect(day),
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 8),
                child: Column(
                  children: [
                    Text(
                      DateFormat("EEE", "id_ID").format(day),
                      style: TextStyle(color: colors.muted),
                    ),
                    const SizedBox(height: 8),
                    Container(
                      width: 38,
                      height: 38,
                      alignment: Alignment.center,
                      decoration: BoxDecoration(
                        color: selected ? Theme.of(context).colorScheme.primary : null,
                        borderRadius: BorderRadius.circular(13),
                      ),
                      child: Text(
                        "${day.day}",
                        style: TextStyle(
                          color: selected ? Theme.of(context).colorScheme.onPrimary : null,
                        ),
                      ),
                    ),
                    const SizedBox(height: 4),
                    SizedBox(
                      height: 4,
                      child: hasEvents
                          ? Container(
                              width: 4,
                              decoration: BoxDecoration(
                                color: selected
                                    ? Theme.of(context).colorScheme.primary
                                    : CampusTheme.primary,
                                shape: BoxShape.circle,
                              ),
                            )
                          : null,
                    ),
                  ],
                ),
              ),
            ),
          ),
        );
      }),
    );
  }

  bool _sameDate(DateTime left, DateTime right) =>
      left.year == right.year && left.month == right.month && left.day == right.day;
}
