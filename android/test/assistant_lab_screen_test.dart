import "package:campusos/core/theme/campus_theme.dart";
import "package:campusos/features/assistant_lab/data/assistant_role_provider.dart";
import "package:campusos/features/assistant_lab/presentation/assistant_attendance_screen.dart";
import "package:campusos/features/assistant_lab/presentation/assistant_schedule_screen.dart";
import "package:campusos/features/auth/presentation/auth_controller.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:flutter_test/flutter_test.dart";
import "package:material_ui/material_ui.dart";

void main() {
  testWidgets("student role cannot access assistant routes directly", (tester) async {
    await tester.pumpWidget(_app(const AssistantScheduleScreen(), role: "student"));
    await tester.pumpAndSettle();

    expect(find.text("Akses tidak tersedia"), findsOneWidget);
    expect(find.text("Praktikum Logika Digital"), findsNothing);
  });

  testWidgets("assistant demo sees fictional schedule and read-only attendance", (tester) async {
    await tester.pumpWidget(_app(const AssistantScheduleScreen(), role: "assistant"));
    await tester.pumpAndSettle();
    expect(find.text("Praktikum Logika Digital"), findsOneWidget);
    expect(find.textContaining("hanya contoh"), findsOneWidget);
    expect(find.byType(FilledButton), findsNothing);

    await tester.pumpWidget(_app(const AssistantAttendanceScreen(), role: "assistant"));
    await tester.pumpAndSettle();
    expect(find.textContaining("Riwayat berikut hanya simulasi."), findsOneWidget);
    expect(find.text("6 dari 8 pertemuan: hadir"), findsOneWidget);
    expect(find.byType(FilledButton), findsNothing);
    expect(find.byType(OutlinedButton), findsNothing);
  });

  testWidgets("assistant demo screens meet contrast in light and dark themes", (tester) async {
    for (final theme in [CampusTheme.light(), CampusTheme.dark()]) {
      await tester.pumpWidget(
        _app(const AssistantScheduleScreen(), role: "assistant", theme: theme),
      );
      await tester.pumpAndSettle();
      await expectLater(tester, meetsGuideline(textContrastGuideline));
      await tester.pumpWidget(
        _app(const AssistantAttendanceScreen(), role: "assistant", theme: theme),
      );
      await tester.pumpAndSettle();
      await expectLater(tester, meetsGuideline(textContrastGuideline));
    }
  });

  testWidgets("server assistant screens explain the unavailable APIs", (tester) async {
    await tester.pumpWidget(_serverApp(const AssistantScheduleScreen()));
    await tester.pumpAndSettle();
    expect(find.text("Jadwal pendampingan belum tersedia"), findsOneWidget);
    expect(find.textContaining("API penugasan Asisten lab belum tersedia"), findsOneWidget);

    await tester.pumpWidget(_serverApp(const AssistantAttendanceScreen()));
    await tester.pumpAndSettle();
    expect(find.text("Data presensi asisten belum tersedia"), findsOneWidget);
    expect(find.textContaining("API riwayat presensi asisten belum tersedia"), findsOneWidget);
  });
}

Widget _app(Widget home, {required String role, ThemeData? theme}) => ProviderScope(
  overrides: [authControllerProvider.overrideWith(() => _FixedAuthController(role))],
  child: MaterialApp(
    theme: theme ?? CampusTheme.light(),
    locale: const Locale("id", "ID"),
    supportedLocales: const [Locale("id", "ID")],
    localizationsDelegates: GlobalMaterialLocalizations.delegates,
    home: home,
  ),
);

class _FixedAuthController extends AuthController {
  _FixedAuthController(this.role);

  final String role;

  @override
  AuthState build() => AuthState(isAuthenticated: true, isDemo: true, demoRole: role);
}

Widget _serverApp(Widget home) => ProviderScope(
  overrides: [
    authControllerProvider.overrideWith(_ServerAuthController.new),
    assistantRoleProvider.overrideWith((ref) async => true),
  ],
  child: MaterialApp(theme: CampusTheme.light(), home: home),
);

class _ServerAuthController extends AuthController {
  @override
  AuthState build() => const AuthState(isAuthenticated: true);
}
