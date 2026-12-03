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

HomeData demoHomeData({Profile profile = Profile.demo}) {
  final today = CampusDateTime.now();
  final startsAt = CampusDateTime.fromJakarta(
    year: today.year,
    month: today.month,
    day: today.day,
    hour: 10,
  );
  return HomeData(
    profile: profile,
    tasks: CampusTask.demo,
    scheduleAvailable: true,
    events: [
      ScheduleEvent(
        id: "demo-event-1",
        courseId: "demo-course-1",
        title: "Pemrograman Dasar",
        kind: "kuliah",
        startsAt: startsAt,
        endsAt: startsAt.add(const Duration(minutes: 100)),
        room: "Ruang Demo 204",
        source: "demo",
        courseCode: "IF101",
        section: "A",
        sks: 3,
      ),
      ScheduleEvent(
        id: "demo-event-2",
        courseId: "demo-course-2",
        title: "Sistem Basis Data",
        kind: "praktikum",
        startsAt: startsAt.add(const Duration(hours: 3)),
        endsAt: startsAt.add(const Duration(hours: 5)),
        room: "Lab Demo 1",
        source: "demo",
        courseCode: "IF202",
        section: "B",
        sks: 2,
      ),
    ],
  );
}
