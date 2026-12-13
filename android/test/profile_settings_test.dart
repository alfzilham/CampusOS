import "package:campusos/features/update/data/update_service.dart";
import "package:campusos/core/providers.dart";
import "package:campusos/core/theme/campus_theme.dart";
import "package:campusos/features/home/data/home_repository.dart";
import "package:campusos/features/home/domain/campus_models.dart";
import "package:campusos/features/profile/presentation/profile_screen.dart";
import "package:campusos/features/settings/data/appearance_controller.dart";
import "package:campusos/features/settings/presentation/settings_screen.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:flutter_test/flutter_test.dart";
import "package:material_ui/material_ui.dart";
import "package:shared_preferences/shared_preferences.dart";

void main() {
  test("appearance selection persists as a local preference", () async {
    SharedPreferences.setMockInitialValues({});
    final container = ProviderContainer();
    addTearDown(container.dispose);

    await container.read(appearanceControllerProvider.notifier).setMode(ThemeMode.dark);
    final preferences = await SharedPreferences.getInstance();
    expect(preferences.getString("appearance_mode"), "dark");
    expect(container.read(appearanceControllerProvider), ThemeMode.dark);
  });

  testWidgets("profile displays identity from the authenticated profile provider", (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          homeDataProvider.overrideWith(
            (ref) => const HomeData(
              profile: Profile(
                id: "user-1",
                name: "Mahasiswa Uji",
                email: "uji@kampus.ac.id",
                username: "2300000001",
                role: "student",
              ),
              tasks: [],
              events: [],
              scheduleAvailable: true,
            ),
          ),
        ],
        child: MaterialApp(theme: CampusTheme.light(), home: const ProfileScreen()),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text("Mahasiswa Uji"), findsOneWidget);
    expect(find.text("uji@kampus.ac.id"), findsOneWidget);
    expect(find.text("2300000001"), findsOneWidget);
    expect(find.text("Mahasiswa"), findsOneWidget);
  });

  testWidgets("settings shows all appearance options", (tester) async {
    SharedPreferences.setMockInitialValues({});
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          updateCheckProvider.overrideWith(
            (ref) async => const UpdateResult(UpdateStatus.unavailable),
          ),
        ],
        child: MaterialApp(theme: CampusTheme.light(), home: const SettingsScreen()),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text("Sistem"), findsOneWidget);
    expect(find.text("Terang"), findsOneWidget);
    expect(find.text("Gelap"), findsOneWidget);
    expect(find.text("CampusOS untuk Android"), findsOneWidget);
  });
}
