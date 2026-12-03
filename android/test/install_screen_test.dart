import "package:campusos/core/theme/campus_theme.dart";
import "package:campusos/features/installation/presentation/install_screen.dart";
import "package:flutter_test/flutter_test.dart";
import "package:go_router/go_router.dart";
import "package:material_ui/material_ui.dart";

void main() {
  testWidgets("installation guidance explains Android app and Chrome steps", (tester) async {
    final router = _router();
    await tester.pumpWidget(_app(router));
    await tester.pumpAndSettle();

    expect(find.text("Aplikasi Android aktif"), findsOneWidget);
    expect(find.text("Pasang versi web di Android"), findsOneWidget);
    expect(find.textContaining("menu titik tiga"), findsOneWidget);
    await tester.scrollUntilVisible(find.textContaining("tidak diantrekan"), 200);
    expect(find.textContaining("tidak diantrekan"), findsOneWidget);
    await tester.scrollUntilVisible(
      find.textContaining("tidak memeriksa atau memasang pembaruan sendiri"),
      200,
    );
    expect(find.textContaining("tidak memeriksa atau memasang pembaruan sendiri"), findsOneWidget);
    expect(find.byType(FilledButton), findsNothing);
    expect(find.byType(OutlinedButton), findsNothing);
    router.dispose();
  });

  testWidgets("installation guidance meets contrast in light and dark themes", (tester) async {
    for (final theme in [CampusTheme.light(), CampusTheme.dark()]) {
      final router = _router();
      await tester.pumpWidget(_app(router, theme: theme));
      await tester.pumpAndSettle();
      await expectLater(tester, meetsGuideline(textContrastGuideline));
      router.dispose();
    }
  });
}

Widget _app(GoRouter router, {ThemeData? theme}) => MaterialApp.router(
  theme: theme ?? CampusTheme.light(),
  locale: const Locale("id", "ID"),
  supportedLocales: const [Locale("id", "ID")],
  localizationsDelegates: GlobalMaterialLocalizations.delegates,
  routerConfig: router,
);

GoRouter _router() => GoRouter(
  initialLocation: "/app/install",
  routes: [GoRoute(path: "/app/install", builder: (context, state) => const InstallScreen())],
);
