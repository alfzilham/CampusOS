import "../../../core/config/campus_datetime.dart";
import "../../../core/network/api_client.dart";
import "../../home/data/home_repository.dart";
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
