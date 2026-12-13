import "package:campusos/core/errors/app_error.dart";
import "package:campusos/core/theme/campus_theme.dart";
import "package:campusos/features/academic/data/academic_records_repository.dart";
import "package:campusos/features/academic/domain/academic_records.dart";
import "package:campusos/features/academic/presentation/academic_calendar_screen.dart";
import "package:campusos/features/academic/presentation/attendance_screen.dart";
import "package:campusos/features/academic/presentation/consultation_screen.dart";
import "package:campusos/features/academic/presentation/final_project_screen.dart";
import "package:campusos/features/academic/presentation/finance_screen.dart";
import "package:campusos/features/academic/presentation/khs_screen.dart";
import "package:campusos/features/academic/presentation/krs_screen.dart";
import "package:campusos/features/academic/presentation/student_card_screen.dart";
import "package:campusos/features/contracts/presentation/contracts_screen.dart";
import "package:campusos/features/rps/presentation/rps_screen.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:flutter_riverpod/misc.dart" show Override;
import "package:flutter_test/flutter_test.dart";
import "package:intl/date_symbol_data_local.dart";
import "package:material_ui/material_ui.dart";

final _offering = ClassOfferingSummary(
  id: "offering-1",
  semesterId: "semester-2026-1",
  code: "IF101",
  title: "Pemrograman Dasar",
  section: "A",
  sks: 3,
  lecturerName: "Dosen Uji",
  room: null,
  enrolledCount: 32,
  archived: false,
);

final _enrollment = Enrollment(
  id: "enrollment-1",
  status: "enrolled",
  enrolledAt: DateTime.utc(2026, 9, 1),
  offering: _offering,
);

final _attendance = AttendanceSummary(
  offeringId: "offering-1",
  offeringCode: "IF101",
  offeringTitle: "Pemrograman Dasar",
  sessionsHeld: 2,
  present: 1,
  permitted: 0,
  sick: 1,
  absent: 0,
  percentage: 50,
  records: const [
    AttendanceRecord(
      sessionId: "s1",
      meetingNumber: 1,
      date: "2026-09-07",
      status: "present",
    ),
  ],
);

Widget _app(Widget home, List<Override> overrides) => ProviderScope(
  overrides: overrides,
  child: MaterialApp(
    theme: CampusTheme.light(),
    locale: const Locale("id", "ID"),
    supportedLocales: const [Locale("id", "ID")],
    localizationsDelegates: GlobalMaterialLocalizations.delegates,
    home: home,
  ),
);

void main() {
  setUpAll(() => initializeDateFormatting("id_ID"));

  testWidgets("student card shows the account identity", (tester) async {
    await tester.pumpWidget(
      _app(
        const StudentCardScreen(),
        [
          studentCardProvider.overrideWith(
            (ref) async => const StudentCard(
              name: "Mahasiswa Uji",
              npm: "2300000001",
              studyProgram: "Teknik Informatika",
              cohort: 2023,
              status: "active",
              semesterLabel: "2026/2027 Ganjil",
              validUntil: null,
            ),
          ),
        ],
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text("Mahasiswa Uji"), findsOneWidget);
    expect(find.text("NPM 2300000001"), findsOneWidget);
    expect(find.text("Aktif"), findsOneWidget);
  });

  testWidgets("KRS lists enrollments and the SKS load", (tester) async {
    await tester.pumpWidget(
      _app(
        const KrsScreen(),
        [
          krsProvider.overrideWith(
            (ref) async => Krs(
              semesterId: "semester-2026-1",
              totalSks: 3,
              maxSks: 24,
              enrollments: [_enrollment],
            ),
          ),
        ],
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text("3 dari 24 SKS"), findsOneWidget);
    expect(find.text("Pemrograman Dasar"), findsOneWidget);
    expect(find.text("Dosen: Dosen Uji"), findsOneWidget);
  });

  testWidgets("KHS shows IPK and per-semester grades", (tester) async {
    await tester.pumpWidget(
      _app(
        const KhsScreen(),
        [
          khsProvider.overrideWith(
            (ref) async => Khs(
              semesters: [
                KhsSemester(
                  semesterId: "semester-2026-1",
                  semesterCode: "2026-1",
                  semesterLabel: "2026/2027 Ganjil",
                  sks: 3,
                  ips: 3.5,
                  items: const [
                    KhsItem(
                      enrollmentId: "e1",
                      code: "IF101",
                      title: "Pemrograman Dasar",
                      sks: 3,
                      score: 85,
                      letter: "A",
                      points: 4,
                    ),
                  ],
                ),
              ],
              ipk: 3.5,
              totalSks: 3,
            ),
          ),
        ],
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text("3.50"), findsOneWidget);
    expect(find.text("2026/2027 Ganjil"), findsOneWidget);
    expect(find.text("A"), findsOneWidget);
  });

  testWidgets("finance shows the outstanding total and records", (tester) async {
    await tester.pumpWidget(
      _app(
        const FinanceScreen(),
        [
          financeProvider.overrideWith(
            (ref) async => FinanceData(
              outstandingIdr: 1500000,
              records: [
                FinanceRecord(
                  id: "f1",
                  description: "UKT semester ini",
                  amountIdr: 1500000,
                  status: "billed",
                  dueOn: "2026-12-31",
                  paidOn: null,
                  reference: null,
                  createdAt: DateTime.utc(2026, 12, 1),
                ),
              ],
            ),
          ),
        ],
      ),
    );
    await tester.pumpAndSettle();

    expect(find.textContaining("1.500.000"), findsWidgets);
    expect(find.text("UKT semester ini"), findsOneWidget);
    expect(find.text("Ditagih"), findsOneWidget);
  });

  testWidgets("academic calendar lists events with their date range", (tester) async {
    await tester.pumpWidget(
      _app(
        const AcademicCalendarScreen(),
        [
          academicCalendarProvider.overrideWith(
            (ref) async => const [
              AcademicCalendarEvent(
                id: "c1",
                semesterId: null,
                title: "Awal semester",
                kind: "academic",
                startsOn: "2026-09-01",
                endsOn: null,
              ),
            ],
          ),
        ],
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text("Awal semester"), findsOneWidget);
    expect(find.textContaining("Akademik"), findsWidgets);
  });

  testWidgets("consultation lists advisor requests", (tester) async {
    await tester.pumpWidget(
      _app(
        const ConsultationScreen(),
        [
          consultationsProvider.overrideWith(
            (ref) async => [
              Consultation(
                id: "k1",
                topic: "Rencana studi",
                message: "Ingin berkonsultasi soal rencana studi.",
                status: "requested",
                scheduledAt: null,
                advisorNote: null,
                createdAt: DateTime.utc(2026, 9, 1),
                advisorName: "Dosen Wali",
              ),
            ],
          ),
        ],
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text("Rencana studi"), findsOneWidget);
    expect(find.text("Diajukan"), findsOneWidget);
    expect(find.textContaining("Dosen wali: Dosen Wali"), findsOneWidget);
  });

  testWidgets("final project shows the project and guidance log", (tester) async {
    await tester.pumpWidget(
      _app(
        const FinalProjectScreen(),
        [
          finalProjectProvider.overrideWith(
            (ref) async => FinalProject(
              id: "ta1",
              title: "Sistem Informasi Kampus",
              abstract: "Ringkasan proposal tugas akhir.",
              status: "approved",
              decisionNote: null,
              supervisorName: "Dosen Pembimbing",
              createdAt: DateTime.utc(2026, 9, 1),
              logs: const [
                FinalProjectLog(
                  id: "l1",
                  entryDate: "2026-09-02",
                  summary: "Diskusi awal",
                  authorRole: "student",
                ),
              ],
            ),
          ),
        ],
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text("Sistem Informasi Kampus"), findsOneWidget);
    expect(find.text("Diskusi awal"), findsOneWidget);
    expect(find.text("Disetujui"), findsOneWidget);
  });

  testWidgets("attendance shows the summary and recognises QR links", (tester) async {
    await tester.pumpWidget(
      _app(
        const AttendanceScreen(),
        [
          attendanceSummaryProvider.overrideWith((ref) async => [_attendance]),
        ],
      ),
    );
    await tester.pumpAndSettle();

    expect(find.textContaining("50.0% hadir"), findsOneWidget);
    expect(find.text("Hadir 1"), findsOneWidget);

    await tester.enterText(find.byType(TextField), "https://campus.test/app/absensi#t=abc123");
    await tester.pump();
    expect(find.text("Tautan QR dikenali. Check-in menunggu izin academic:write."), findsOneWidget);

    final checkIn = tester.widget<FilledButton>(find.byType(FilledButton));
    expect(checkIn.onPressed, isNull);
    expect(find.text("Check-in belum aktif"), findsOneWidget);
  });

  testWidgets("RPS detail shows objectives and weekly plan", (tester) async {
    await tester.pumpWidget(
      _app(
        const RpsDetailScreen(offeringId: "offering-1"),
        [
          rpsDocumentProvider.overrideWith(
            (ref, offeringId) async => RpsDocument(
              offeringId: offeringId,
              objectives: "Mahasiswa memahami dasar pemrograman.",
              weeks: const [RpsWeek(week: 1, topic: "Pengantar", method: null, assessment: null)],
              references: const ["Buku Uji"],
              updatedAt: DateTime.utc(2026, 9, 1),
            ),
          ),
        ],
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text("Mahasiswa memahami dasar pemrograman."), findsOneWidget);
    expect(find.text("Pengantar"), findsOneWidget);
    expect(find.text("Buku Uji"), findsNothing);
    expect(find.textContaining("Buku Uji"), findsOneWidget);
  });

  testWidgets("contract detail shows grading components", (tester) async {
    await tester.pumpWidget(
      _app(
        const ContractDetailScreen(offeringId: "offering-1"),
        [
          courseContractProvider.overrideWith(
            (ref, offeringId) async => CourseContract(
              offeringId: offeringId,
              body: "Kontrak perkuliahan semester ini.",
              grading: const [GradingComponent(component: "UAS", weightPercent: 40)],
              minAttendancePercent: 75,
              updatedAt: DateTime.utc(2026, 9, 1),
            ),
          ),
        ],
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text("Kontrak perkuliahan semester ini."), findsOneWidget);
    expect(find.text("UAS"), findsOneWidget);
    expect(find.text("40%"), findsOneWidget);
  });

  testWidgets("rate limited errors show a clear message, not raw transport text", (tester) async {
    await tester.pumpWidget(
      _app(
        const KrsScreen(),
        [
          krsProvider.overrideWith(
            (ref) => Future.error(
              const AppError(
                "Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.",
                code: "RATE_LIMITED",
              ),
            ),
          ),
        ],
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text("Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi."), findsOneWidget);
    expect(find.byIcon(Icons.hourglass_empty_rounded), findsOneWidget);
    expect(find.text("Coba lagi"), findsOneWidget);
  });

  testWidgets("a missing final project is an honest empty state", (tester) async {
    await tester.pumpWidget(
      _app(const FinalProjectScreen(), [finalProjectProvider.overrideWith((ref) async => null)]),
    );
    await tester.pumpAndSettle();

    expect(find.text("Belum ada tugas akhir"), findsOneWidget);
  });
}
