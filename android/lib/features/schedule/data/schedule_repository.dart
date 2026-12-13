import "../../../core/config/campus_datetime.dart";
import "../../../core/network/api_client.dart";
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
}
