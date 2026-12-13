import "package:campusos/core/theme/campus_theme.dart";
import "package:campusos/features/home/domain/campus_models.dart";
import "package:campusos/features/schedule/data/schedule_providers.dart";
import "package:campusos/features/schedule/domain/schedule_models.dart";
import "package:campusos/features/schedule/presentation/calendar_screen.dart";
import "package:campusos/features/schedule/presentation/schedule_screen.dart";
import "package:campusos/core/config/campus_datetime.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:flutter_test/flutter_test.dart";
import "package:material_ui/material_ui.dart";
import "package:intl/date_symbol_data_local.dart";
import "package:intl/intl.dart";

void main() {
  testWidgets("today schedule displays localized event details", (tester) async {
    await initializeDateFormatting("id_ID");
    final event = ScheduleEvent(
      id: "event-1",
      courseId: "course-1",
      title: "Pemrograman Dasar",
      kind: "kuliah",
      startsAt: DateTime.utc(2026, 12, 3, 3),
      endsAt: DateTime.utc(2026, 12, 3, 4, 40),
      room: "Ruang 204",
      source: "seed",
      courseCode: "IF101",
      section: "A",
      sks: 3,
    );
    final data = ScheduleTodayData(date: DateTime.utc(2026, 12, 3), events: [event]);

    await tester.pumpWidget(
      ProviderScope(
        overrides: [scheduleTodayProvider.overrideWith((ref) => data)],
        child: MaterialApp(
          theme: CampusTheme.light(),
          locale: const Locale("id", "ID"),
          home: const ScheduleScreen(),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text("Pemrograman Dasar"), findsOneWidget);
    expect(find.text("IF101 · Kelas A"), findsOneWidget);
    expect(find.text("Ruang 204"), findsOneWidget);
    expect(find.text("10:00"), findsOneWidget);
  });

  testWidgets("calendar marks class days and shows empty selected dates", (tester) async {
    await initializeDateFormatting("id_ID");
    tester.view.physicalSize = const Size(720, 1600);
    tester.view.devicePixelRatio = 2;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final today = CampusDateTime.now();
    final week = DateTime.utc(today.year, today.month, today.day - today.weekday + 1);
    final emptyDate = List.generate(7, (index) => week.add(Duration(days: index))).firstWhere(
      (date) => date.weekday != today.weekday,
    );
    final event = ScheduleEvent(
      id: "event-1",
      courseId: "course-1",
      title: "Pemrograman Dasar",
      kind: "kuliah",
      startsAt: CampusDateTime.fromJakarta(
        year: today.year,
        month: today.month,
        day: today.day,
        hour: 10,
      ),
      endsAt: CampusDateTime.fromJakarta(
        year: today.year,
        month: today.month,
        day: today.day,
        hour: 11,
      ),
      room: "Ruang 204",
      source: "CampusOS",
      courseCode: "IF101",
      section: "A",
      sks: 3,
    );

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          scheduleWeekEventsProvider.overrideWith(
            (ref, date) =>
                date.year == week.year && date.month == week.month && date.day == week.day
                ? [event]
                : const <ScheduleEvent>[],
          ),
        ],
        child: MaterialApp(
          theme: CampusTheme.light(),
          locale: const Locale("id", "ID"),
          home: const CalendarScreen(),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text("Pemrograman Dasar"), findsOneWidget);
    expect(find.byTooltip("Minggu berikutnya"), findsOneWidget);

    final emptyDateButton = find.byKey(
      ValueKey("calendar-day-${emptyDate.year}-${emptyDate.month}-${emptyDate.day}"),
    );
    expect(tester.getSize(emptyDateButton).width, greaterThanOrEqualTo(48));

    final semantics = tester.ensureSemantics();
    final todayDate = DateTime.utc(today.year, today.month, today.day);
    final todayButton = find.byKey(
      ValueKey("calendar-day-${todayDate.year}-${todayDate.month}-${todayDate.day}"),
    );
    try {
      expect(
        tester.getSemantics(todayButton).label,
        contains(DateFormat("EEEE, d MMMM y", "id_ID").format(todayDate)),
      );
    } finally {
      semantics.dispose();
    }

    await tester.tap(emptyDateButton);
    await tester.pumpAndSettle();

    expect(find.text("Tidak ada agenda"), findsOneWidget);
  });
}
