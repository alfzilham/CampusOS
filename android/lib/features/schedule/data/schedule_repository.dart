import "../../../core/config/campus_datetime.dart";
import "../../../core/network/api_client.dart";
import "../../home/data/home_repository.dart";
import "../../home/domain/campus_models.dart";
import "../domain/schedule_models.dart";

class ScheduleRepository {
  const ScheduleRepository(this._apiClient);

  final ApiClient _apiClient;

  Future<ScheduleTodayData> loadToday() async {
    final date = CampusDateTime.now();
    final from = CampusDateTime.startOfTodayUtc();
    final to = from.add(const Duration(days: 1));
    final events = await _apiClient.getScheduleEvents(from: from, to: to);
    return ScheduleTodayData(date: date, events: events);
  }

  Future<List<ScheduleTerm>> loadTerms() => _apiClient.getScheduleTerms();

  Future<List<ScheduleCourse>> loadCourses(String termId) => _apiClient.getScheduleCourses(termId);

  Future<List<ScheduleEvent>> loadWeek(DateTime weekStart) {
    final from = CampusDateTime.fromJakarta(
      year: weekStart.year,
      month: weekStart.month,
      day: weekStart.day,
    );
    final nextWeek = weekStart.add(const Duration(days: 7));
    final to = CampusDateTime.fromJakarta(
      year: nextWeek.year,
      month: nextWeek.month,
      day: nextWeek.day,
    );
    return _apiClient.getScheduleEvents(from: from, to: to);
  }

  static List<ScheduleEvent> demoWeekEvents(int year, int month, int day) {
    final templates = demoHomeData().events;
    final weekStart = DateTime.utc(year, month, day);
    return [
      for (final template in templates)
        for (var offset = 0; offset < 7; offset++)
          if (weekStart.add(Duration(days: offset)).weekday ==
              CampusDateTime.inJakarta(template.startsAt).weekday)
            ScheduleEvent(
              id: "${template.id}-${weekStart.year}-${weekStart.month}-${weekStart.day + offset}",
              courseId: template.courseId,
              title: template.title,
              kind: template.kind,
              startsAt: _atDay(template.startsAt, weekStart.add(Duration(days: offset))),
              endsAt: template.endsAt == null
                  ? null
                  : _atDay(template.endsAt!, weekStart.add(Duration(days: offset))),
              room: template.room,
              source: template.source,
              courseCode: template.courseCode,
              section: template.section,
              sks: template.sks,
            ),
    ];
  }

  static DateTime _atDay(DateTime instant, DateTime day) {
    final wall = CampusDateTime.inJakarta(instant);
    return CampusDateTime.fromJakarta(
      year: day.year,
      month: day.month,
      day: day.day,
      hour: wall.hour,
      minute: wall.minute,
    );
  }

  static const demoTerms = [
    ScheduleTerm(id: "demo-term-current", label: "Semester Ganjil 2026/2027", active: true),
    ScheduleTerm(id: "demo-term-previous", label: "Semester Genap 2025/2026", active: false),
  ];

  static List<ScheduleCourse> demoCourses(String termId) {
    final demoSchedule = demoHomeData().events;
    if (termId != "demo-term-current") return const [];
    return [
      ScheduleCourse(
        id: "demo-course-1",
        termId: termId,
        code: "IF101",
        title: "Pemrograman Dasar",
        section: "A",
        sks: 3,
        events: [
          ScheduleMeeting(startsAt: demoSchedule[0].startsAt, endsAt: demoSchedule[0].endsAt),
        ],
      ),
      ScheduleCourse(
        id: "demo-course-2",
        termId: termId,
        code: "IF202",
        title: "Sistem Basis Data",
        section: "B",
        sks: 2,
        events: [
          ScheduleMeeting(startsAt: demoSchedule[1].startsAt, endsAt: demoSchedule[1].endsAt),
        ],
      ),
    ];
  }
}
