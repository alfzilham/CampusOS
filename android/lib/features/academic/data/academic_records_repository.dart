import "package:flutter_riverpod/flutter_riverpod.dart";

import "../../../core/network/api_client.dart";
import "../../../core/providers.dart";
import "../../home/domain/campus_models.dart";
import "../domain/academic_records.dart";

final currentProfileProvider = FutureProvider<Profile>(
  (ref) => ref.watch(apiClientProvider).getProfile(),
);

final studentCardProvider = FutureProvider<StudentCard>(
  (ref) => ref.watch(apiClientProvider).getStudentCard(),
);

final krsProvider = FutureProvider<Krs>((ref) => ref.watch(apiClientProvider).getKrs());

final khsProvider = FutureProvider<Khs>((ref) => ref.watch(apiClientProvider).getKhs());

final financeProvider = FutureProvider<FinanceData>(
  (ref) => ref.watch(apiClientProvider).getFinance(),
);

final rpsDocumentProvider = FutureProvider.family<RpsDocument?, String>(
  (ref, offeringId) => ref.watch(apiClientProvider).getRps(offeringId),
);

final courseContractProvider = FutureProvider.family<CourseContract?, String>(
  (ref, offeringId) => ref.watch(apiClientProvider).getCourseContract(offeringId),
);

final academicCalendarProvider = FutureProvider<List<AcademicCalendarEvent>>(
  (ref) => ref.watch(apiClientProvider).getAcademicCalendar(),
);

final consultationsProvider = FutureProvider<List<Consultation>>(
  (ref) => ref.watch(apiClientProvider).getConsultations(),
);

final finalProjectProvider = FutureProvider<FinalProject?>(
  (ref) => ref.watch(apiClientProvider).getFinalProject(),
);

final attendanceSummaryProvider = FutureProvider<List<AttendanceSummary>>(
  (ref) => ref.watch(apiClientProvider).getAttendance(),
);

final attendanceCheckInProvider = Provider<AttendanceCheckIn>(
  (ref) => AttendanceCheckIn(ref.watch(apiClientProvider)),
);

class AttendanceCheckIn {
  const AttendanceCheckIn(this._apiClient);

  final ApiClient _apiClient;

  Future<CheckInResult> submit(String token) => _apiClient.checkInAttendance(token);
}
