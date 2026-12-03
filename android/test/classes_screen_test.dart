import "dart:async";

import "package:campusos/core/theme/campus_theme.dart";
import "package:campusos/features/auth/presentation/auth_controller.dart";
import "package:campusos/features/classes/data/classes_repository.dart";
import "package:campusos/features/classes/domain/campus_class.dart";
import "package:campusos/features/classes/presentation/classes_screen.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:flutter_test/flutter_test.dart";
import "package:material_ui/material_ui.dart";

void main() {
  testWidgets("demo class list filters by type and lists active classes", (tester) async {
    await tester.pumpWidget(_demoApp(const ClassesScreen()));
    await tester.pumpAndSettle();

    expect(find.text("Pemrograman Dasar"), findsOneWidget);
    expect(find.text("Pendidikan Kewarganegaraan"), findsNothing);
    expect(find.text("Mode demo · seluruh data bersifat fiktif"), findsNothing);

    await tester.tap(find.text("Umum (1)"));
    await tester.pumpAndSettle();
    expect(find.text("Pendidikan Kewarganegaraan"), findsOneWidget);
    expect(find.text("Pemrograman Dasar"), findsNothing);
  });

  testWidgets("attendance detail stays readable and read-only in both themes", (tester) async {
    for (final theme in [CampusTheme.light(), CampusTheme.dark()]) {
      await tester.pumpWidget(
        _demoApp(const ClassAttendanceScreen(classId: "if101"), theme: theme),
      );
      await tester.pumpAndSettle();

      expect(find.text("Detail presensi"), findsOneWidget);
      expect(
        tester.widgetList<Text>(find.byType(Text)).map((text) => text.data),
        contains("12 dari 13 sesi"),
      );
      expect(find.text("Status kehadiran per pertemuan. Data ini hanya simulasi."), findsOneWidget);
      expect(find.text("Hadir"), findsWidgets);
      expect(find.textContaining("Presensi sekarang"), findsNothing);
      await expectLater(tester, meetsGuideline(textContrastGuideline));
    }
  });

  testWidgets("server mode displays classes returned by the API", (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          classCatalogProvider.overrideWith(
            (ref, archived) async => archived
                ? const []
                : [
                    CampusClass(
                      id: "server-class-1",
                      courseId: "IF101",
                      code: "IF101",
                      title: "Pemrograman Dasar",
                      termId: "2026-1",
                      termLabel: "2026/2027 Ganjil",
                      section: "A",
                      credits: 3,
                      archived: false,
                      source: "SIM Kuliah",
                      events: [
                        CampusClassEvent(
                          startsAt: DateTime.utc(2026, 12, 4, 1),
                          endsAt: DateTime.utc(2026, 12, 4, 2, 40),
                          room: "Ruang 2.04",
                          kind: "kuliah",
                        ),
                      ],
                    ),
                  ],
          ),
        ],
        child: MaterialApp(theme: CampusTheme.light(), home: const ClassesScreen()),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text("Pemrograman Dasar"), findsOneWidget);
    expect(find.text("Kelas diarsipkan"), findsOneWidget);
  });

  testWidgets("server mode keeps attendance unavailable without a presence API", (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        child: MaterialApp(theme: CampusTheme.light(), home: const AttendanceScreen()),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text("Riwayat presensi belum tersedia"), findsOneWidget);
    expect(find.textContaining("API kehadiran belum tersedia"), findsOneWidget);
  });

  testWidgets("server class detail uses API events without demo participants or attendance", (
    tester,
  ) async {
    final course = CampusClass(
      id: "server-class-1",
      courseId: "IF101",
      code: "IF101",
      title: "Pemrograman Dasar",
      termId: "2026-1",
      termLabel: "2026/2027 Ganjil",
      section: "A",
      credits: 3,
      archived: false,
      source: "SIM Kuliah",
      events: [
        CampusClassEvent(
          startsAt: DateTime.utc(2026, 12, 4, 1),
          endsAt: DateTime.utc(2026, 12, 4, 2, 40),
          room: "Ruang 2.04",
          kind: "kuliah",
        ),
      ],
    );
    await tester.pumpWidget(
      ProviderScope(
        overrides: [classDetailProvider.overrideWith((ref, classId) async => course)],
        child: MaterialApp(
          theme: CampusTheme.light(),
          home: const ClassDetailScreen(classId: "server-class-1"),
        ),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text("Pemrograman Dasar"), findsOneWidget);
    expect(find.text("Jadwal pertemuan"), findsOneWidget);
    expect(find.textContaining("Ruang 2.04"), findsOneWidget);
    expect(find.text("Data tambahan belum tersedia"), findsNothing);
    expect(find.text("Dosen Demo 1"), findsNothing);
    expect(find.text("Lihat detail presensi"), findsNothing);
  });

  testWidgets("class list shows loading and empty states", (tester) async {
    final pending = Completer<List<CampusClass>>();
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          authControllerProvider.overrideWith(_DemoAuthController.new),
          classCatalogProvider.overrideWith((ref, archived) => pending.future),
        ],
        child: MaterialApp(theme: CampusTheme.light(), home: const ClassesScreen()),
      ),
    );
    expect(find.byType(CircularProgressIndicator), findsOneWidget);

    pending.complete(const []);
    await tester.pumpAndSettle();
    expect(find.text("Belum ada kelas"), findsOneWidget);
  });

  testWidgets("class list shows a retryable offline error state", (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          authControllerProvider.overrideWith(_DemoAuthController.new),
          classCatalogProvider.overrideWith((ref, archived) => Future.error(StateError("offline"))),
        ],
        child: MaterialApp(theme: CampusTheme.light(), home: const ClassesScreen()),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text("Data kelas belum dapat dimuat"), findsOneWidget);
    expect(find.text("Coba lagi"), findsOneWidget);
  });
}

Widget _demoApp(Widget home, {ThemeData? theme}) => ProviderScope(
  overrides: [
    authControllerProvider.overrideWith(_DemoAuthController.new),
    classCatalogProvider.overrideWith(
      (ref, archived) async =>
          CampusClass.demo.where((course) => course.archived == archived).toList(growable: false),
    ),
    classDetailProvider.overrideWith(
      (ref, classId) async => CampusClass.demo.firstWhere((course) => course.id == classId),
    ),
  ],
  child: MaterialApp(
    theme: theme ?? CampusTheme.light(),
    locale: const Locale("id", "ID"),
    supportedLocales: const [Locale("id", "ID")],
    localizationsDelegates: GlobalMaterialLocalizations.delegates,
    home: home,
  ),
);

class _DemoAuthController extends AuthController {
  @override
  AuthState build() => const AuthState(isAuthenticated: true, isDemo: true);
}
