import "package:campusos/core/theme/campus_theme.dart";
import "package:campusos/features/assistant_lab/data/assistant_role_provider.dart";
import "package:campusos/features/assistant_lab/presentation/assistant_attendance_screen.dart";
import "package:campusos/features/assistant_lab/presentation/assistant_schedule_screen.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:flutter_test/flutter_test.dart";
import "package:material_ui/material_ui.dart";

void main() {
  testWidgets("student role cannot access assistant routes directly", (tester) async {
    await tester.pumpWidget(_app(const AssistantScheduleScreen(), allowed: false));
    await tester.pumpAndSettle();

    expect(find.text("Akses tidak tersedia"), findsOneWidget);
    expect(find.text("Jadwal pendampingan belum tersedia"), findsNothing);
  });

  testWidgets("assistant screens explain the unavailable APIs", (tester) async {
    await tester.pumpWidget(_app(const AssistantScheduleScreen(), allowed: true));
    await tester.pumpAndSettle();
    expect(find.text("Jadwal pendampingan belum tersedia"), findsOneWidget);
    expect(find.textContaining("API penugasan Asisten lab belum tersedia"), findsOneWidget);

    await tester.pumpWidget(_app(const AssistantAttendanceScreen(), allowed: true));
    await tester.pumpAndSettle();
    expect(find.text("Data presensi asisten belum tersedia"), findsOneWidget);
    expect(find.textContaining("API riwayat presensi asisten belum tersedia"), findsOneWidget);
  });

  testWidgets("assistant screens meet contrast in light and dark themes", (tester) async {
    for (final theme in [CampusTheme.light(), CampusTheme.dark()]) {
      await tester.pumpWidget(_app(const AssistantScheduleScreen(), allowed: true, theme: theme));
      await tester.pumpAndSettle();
      await expectLater(tester, meetsGuideline(textContrastGuideline));
      await tester.pumpWidget(_app(const AssistantAttendanceScreen(), allowed: true, theme: theme));
      await tester.pumpAndSettle();
      await expectLater(tester, meetsGuideline(textContrastGuideline));
    }
  });
}

Widget _app(Widget home, {required bool allowed, ThemeData? theme}) => ProviderScope(
  overrides: [assistantRoleProvider.overrideWith((ref) async => allowed)],
  child: MaterialApp(
    theme: theme ?? CampusTheme.light(),
    locale: const Locale("id", "ID"),
    supportedLocales: const [Locale("id", "ID")],
    localizationsDelegates: GlobalMaterialLocalizations.delegates,
    home: home,
  ),
);
