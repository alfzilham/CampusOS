import "package:flutter_riverpod/flutter_riverpod.dart";

import "../../../core/config/campus_datetime.dart";
import "../../../core/providers.dart";
import "../../auth/presentation/auth_controller.dart";
import "../../home/data/home_repository.dart";
import "../../home/domain/campus_models.dart";
import "../domain/schedule_models.dart";
import "schedule_repository.dart";

final scheduleRepositoryProvider = Provider<ScheduleRepository>(
  (ref) => ScheduleRepository(ref.watch(apiClientProvider)),
);

final scheduleTodayProvider = FutureProvider<ScheduleTodayData>((ref) {
  if (ref.watch(authControllerProvider).isDemo) {
    final demo = demoHomeData();
    return ScheduleTodayData(date: CampusDateTime.now(), events: demo.events);
  }
  return ref.watch(scheduleRepositoryProvider).loadToday();
});

final scheduleTermsProvider = FutureProvider<List<ScheduleTerm>>((ref) {
  if (ref.watch(authControllerProvider).isDemo) return ScheduleRepository.demoTerms;
  return ref.watch(scheduleRepositoryProvider).loadTerms();
});

final scheduleCoursesProvider = FutureProvider.family<List<ScheduleCourse>, String>((ref, termId) {
  if (ref.watch(authControllerProvider).isDemo) return ScheduleRepository.demoCourses(termId);
  return ref.watch(scheduleRepositoryProvider).loadCourses(termId);
});

final scheduleWeekEventsProvider = FutureProvider.family<List<ScheduleEvent>, DateTime>((
  ref,
  weekStart,
) {
  if (ref.watch(authControllerProvider).isDemo) {
    return ScheduleRepository.demoWeekEvents(weekStart.year, weekStart.month, weekStart.day);
  }
  return ref.watch(scheduleRepositoryProvider).loadWeek(weekStart);
});
