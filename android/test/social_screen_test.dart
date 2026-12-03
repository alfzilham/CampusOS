import "package:campusos/core/theme/campus_theme.dart";
import "package:campusos/features/social/presentation/social_screen.dart";
import "package:flutter_test/flutter_test.dart";
import "package:go_router/go_router.dart";
import "package:material_ui/material_ui.dart";

void main() {
  testWidgets("social screen keeps the intentional verified-links empty state", (tester) async {
    final router = _router();
    await tester.pumpWidget(_app(router));
    await tester.pumpAndSettle();

    expect(find.text("Sosial"), findsOneWidget);
    expect(find.text("Belum ada tautan sosial resmi"), findsOneWidget);
    expect(find.textContaining("tidak menampilkan tautan palsu"), findsOneWidget);
    expect(find.textContaining("https://"), findsNothing);
    expect(find.text("Instagram"), findsNothing);
    expect(find.byType(TextButton), findsNothing);
    expect(find.byType(OutlinedButton), findsNothing);
    router.dispose();
  });

  testWidgets("social empty state meets contrast in light and dark themes", (tester) async {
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
  initialLocation: "/app/sosial",
  routes: [GoRoute(path: "/app/sosial", builder: (context, state) => const SocialScreen())],
);
