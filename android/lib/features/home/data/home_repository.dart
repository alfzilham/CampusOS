import "../../../core/network/api_client.dart";
import "../../../core/config/campus_datetime.dart";
import "../domain/campus_models.dart";

class HomeData {
  const HomeData({
    required this.profile,
    required this.tasks,
    required this.events,
    required this.scheduleAvailable,
  });

  final Profile profile;
  final List<CampusTask> tasks;
  final List<ScheduleEvent> events;
  final bool scheduleAvailable;
}

class HomeRepository {
  HomeRepository(this._apiClient);

  final ApiClient _apiClient;

  Future<HomeData> load() async {
    final from = CampusDateTime.startOfTodayUtc();
    final results = await Future.wait<Object>([
      _apiClient.getProfile(),
      _apiClient.getTasks(limit: 20),
      _apiClient.getScheduleEvents(from: from, to: from.add(const Duration(days: 1))),
    ]);
    return HomeData(
      profile: results[0] as Profile,
      tasks: results[1] as List<CampusTask>,
      events: results[2] as List<ScheduleEvent>,
      scheduleAvailable: true,
    );
  }
}
