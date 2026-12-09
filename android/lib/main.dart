import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:intl/date_symbol_data_local.dart";
import "package:intl/intl.dart";

import "core/config/app_config.dart";
import "core/router/app_router.dart";
import "core/theme/campus_theme.dart";
import "features/auth/presentation/auth_controller.dart";
import "features/settings/data/appearance_controller.dart";

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final configProblems = AppConfig.validate();
  if (configProblems.isNotEmpty) {
    runApp(ConfigErrorApp(problems: configProblems));
    return;
  }
  await initializeDateFormatting("id_ID");
  Intl.defaultLocale = "id_ID";
  final container = ProviderContainer();
  await container.read(authControllerProvider.notifier).restoreSession();
  runApp(UncontrolledProviderScope(container: container, child: const CampusOSApp()));
}

class CampusOSApp extends ConsumerWidget {
  const CampusOSApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) => MaterialApp.router(
    title: "CampusOS",
    debugShowCheckedModeBanner: false,
    theme: CampusTheme.light(),
    darkTheme: CampusTheme.dark(),
    themeMode: ref.watch(appearanceControllerProvider),
    locale: const Locale("id", "ID"),
    supportedLocales: const [Locale("id", "ID"), Locale("en", "US")],
    localizationsDelegates: GlobalMaterialLocalizations.delegates,
    routerConfig: ref.watch(routerProvider),
  );
}

/// Shown instead of the app when a release build is misconfigured. It never
/// shows configuration values, only which setting is wrong.
class ConfigErrorApp extends StatelessWidget {
  const ConfigErrorApp({super.key, required this.problems});

  final List<String> problems;

  @override
  Widget build(BuildContext context) => MaterialApp(
    title: "CampusOS",
    debugShowCheckedModeBanner: false,
    theme: CampusTheme.light(),
    home: Scaffold(
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                "Konfigurasi aplikasi tidak valid",
                style: TextStyle(fontSize: 20, fontWeight: FontWeight.w700),
              ),
              const SizedBox(height: 12),
              const Text("Build ini tidak dapat dijalankan. Hubungi pengelola CampusOS."),
              const SizedBox(height: 12),
              for (final problem in problems) Text("• $problem"),
            ],
          ),
        ),
      ),
    ),
  );
}
