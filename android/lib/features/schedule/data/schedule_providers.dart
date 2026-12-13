import "package:flutter_riverpod/flutter_riverpod.dart";

import "../../../core/providers.dart";
import "../../home/domain/campus_models.dart";
import "../domain/schedule_models.dart";
import "schedule_repository.dart";

final scheduleRepositoryProvider = Provider<ScheduleRepository>(
  (ref) => ScheduleRepository(ref.watch(apiClientProvider)),
);

final scheduleTodayProvider = FutureProvider<ScheduleTodayData>(
  (ref) => ref.watch(scheduleRepositoryProvider).loadToday(),
);

final scheduleTermsProvider = FutureProvider<List<ScheduleTerm>>(
  (ref) => ref.watch(scheduleRepositoryProvider).loadTerms(),
);

final scheduleCoursesProvider = FutureProvider.family<List<ScheduleCourse>, String>(
  (ref, termId) => ref.watch(scheduleRepositoryProvider).loadCourses(termId),
);

final scheduleWeekEventsProvider = FutureProvider.family<List<ScheduleEvent>, DateTime>(
  (ref, weekStart) => ref.watch(scheduleRepositoryProvider).loadWeek(weekStart),
);
