import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:intl/date_symbol_data_local.dart";
import "package:intl/intl.dart";

import "core/router/app_router.dart";
import "core/theme/campus_theme.dart";
import "features/auth/presentation/auth_controller.dart";
import "features/settings/data/appearance_controller.dart";

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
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
