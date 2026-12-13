import "dart:async";

import "package:campusos/core/theme/campus_theme.dart";
import "package:campusos/features/classes/data/classes_repository.dart";
import "package:campusos/features/classes/domain/campus_class.dart";
import "package:campusos/features/classes/presentation/classes_screen.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:flutter_test/flutter_test.dart";
import "package:intl/date_symbol_data_local.dart";
import "package:material_ui/material_ui.dart";

CampusClass _course({bool archived = false}) => CampusClass(
  id: "server-class-1",
  courseId: "IF101",
  code: "IF101",
  title: "Pemrograman Dasar",
  termId: "semester-2026-1",
  termLabel: "2026/2027 Ganjil",
  section: "A",
  credits: 3,
  archived: archived,
  source: "CampusOS",
  events: [
    CampusClassEvent(
      startsAt: DateTime.utc(2026, 12, 4, 1),
      endsAt: DateTime.utc(2026, 12, 4, 2, 40),
      room: "Ruang 2.04",
      kind: "kuliah",
    ),
  ],
);

void main() {
  setUpAll(() => initializeDateFormatting("id_ID"));

  testWidgets("class list displays classes returned by the API", (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          classCatalogProvider.overrideWith(
            (ref, archived) async => archived ? const [] : [_course()],
          ),
        ],
        child: MaterialApp(theme: CampusTheme.light(), home: const ClassesScreen()),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text("Pemrograman Dasar"), findsOneWidget);
    expect(find.text("Kelas diarsipkan"), findsOneWidget);
  });

  testWidgets("attendance screen states that attendance is unavailable", (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        child: MaterialApp(theme: CampusTheme.light(), home: const AttendanceScreen()),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text("Presensi belum tersedia di aplikasi"), findsOneWidget);
    expect(find.textContaining("sistem resmi kampus"), findsOneWidget);
  });

  testWidgets("class detail uses API events and shows no fabricated participants", (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [classDetailProvider.overrideWith((ref, classId) async => _course())],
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
    expect(find.text("Lihat detail presensi"), findsNothing);

    await tester.tap(find.text("Peserta"));
    await tester.pumpAndSettle();
    expect(find.text("Daftar peserta belum tersedia"), findsOneWidget);
  });

  testWidgets("class list shows loading and empty states", (tester) async {
    final pending = Completer<List<CampusClass>>();
    await tester.pumpWidget(
      ProviderScope(
        overrides: [classCatalogProvider.overrideWith((ref, archived) => pending.future)],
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
