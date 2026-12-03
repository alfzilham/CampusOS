import "package:campusos/core/theme/campus_theme.dart";
import "package:campusos/features/auth/presentation/auth_controller.dart";
import "package:campusos/features/chat/presentation/chat_screen.dart";
import "package:campusos/features/chat/presentation/chat_thread_screen.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:flutter_test/flutter_test.dart";
import "package:go_router/go_router.dart";
import "package:material_ui/material_ui.dart";

void main() {
  testWidgets("demo inbox searches and opening a thread clears unread count", (tester) async {
    final router = _router(demo: true);
    await tester.pumpWidget(_app(router, demo: true));
    await tester.pumpAndSettle();

    expect(find.text("Contoh obrolan · hanya tersimpan selama sesi demo"), findsOneWidget);
    expect(find.text("2 baru"), findsOneWidget);
    await tester.enterText(find.byType(TextField), "praktikum");
    await tester.pumpAndSettle();
    expect(find.text("Teman Demo 2"), findsOneWidget);
    expect(find.text("Teman Demo 4"), findsNothing);

    await tester.tap(find.text("Teman Demo 2"));
    await tester.pumpAndSettle();
    expect(find.text("Sudah lihat tugas laporan praktikum 5?"), findsOneWidget);
    router.pop();
    await tester.pumpAndSettle();
    expect(find.text("2 baru"), findsNothing);
  });

  testWidgets("compose starts a fictional thread and sends only a session message", (tester) async {
    final router = _router(demo: true);
    await tester.pumpWidget(_app(router, demo: true));
    await tester.pumpAndSettle();
    await tester.tap(find.byTooltip("Mulai obrolan"));
    await tester.pumpAndSettle();
    await tester.tap(find.textContaining("Teman Demo 3 dengan Nama"));
    await tester.pumpAndSettle();
    expect(find.text("Belum ada pesan. Tulis pesan pertama di bawah."), findsOneWidget);
    expect(find.text("Tidak ada pesan yang dikirim ke siapa pun."), findsNothing);

    await tester.enterText(find.byType(TextField), "Catatan sudah saya kirim ya.");
    await tester.tap(find.byTooltip("Kirim pesan demo"));
    await tester.pumpAndSettle();
    expect(find.text("Catatan sudah saya kirim ya."), findsOneWidget);
    expect(find.textContaining("Terkirim (demo)"), findsOneWidget);
    expect(
      find.text("Pesan disimpan di memori sesi demo; tidak dikirim ke orang sungguhan."),
      findsOneWidget,
    );
  });

  testWidgets("search empty state can be cleared", (tester) async {
    final router = _router(demo: true);
    await tester.pumpWidget(_app(router, demo: true));
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField), "no such conversation");
    await tester.pumpAndSettle();
    expect(find.text("Percakapan tidak ditemukan"), findsOneWidget);
    await tester.tap(find.byTooltip("Hapus pencarian"));
    await tester.pumpAndSettle();
    expect(find.text("Teman Demo 2"), findsOneWidget);
  });

  testWidgets("server mode does not expose fictional conversations or composer", (tester) async {
    final router = _router(demo: false);
    await tester.pumpWidget(_app(router, demo: false));
    await tester.pumpAndSettle();
    expect(find.text("Pesan belum tersedia"), findsOneWidget);
    expect(find.textContaining("API percakapan belum tersedia"), findsOneWidget);
    expect(find.text("Teman Demo 2"), findsNothing);
    router.go("/app/obrolan/ch1");
    await tester.pumpAndSettle();
    expect(find.textContaining("Data contoh hanya dapat dibuka dalam mode demo"), findsOneWidget);
    expect(find.byTooltip("Kirim pesan demo"), findsNothing);
  });

  testWidgets("chat list and thread meet contrast in light and dark themes", (tester) async {
    final router = _router(demo: true);
    for (final theme in [CampusTheme.light(), CampusTheme.dark()]) {
      await tester.pumpWidget(_app(router, demo: true, theme: theme));
      await tester.pumpAndSettle();
      await expectLater(tester, meetsGuideline(textContrastGuideline));
      await tester.tap(find.text("Teman Demo 2"));
      await tester.pumpAndSettle();
      await expectLater(tester, meetsGuideline(textContrastGuideline));
      router.pop();
      await tester.pumpAndSettle();
    }
  });
}

Widget _app(GoRouter router, {required bool demo, ThemeData? theme}) => ProviderScope(
  overrides: [authControllerProvider.overrideWith(() => _FixedAuthController(demo: demo))],
  child: MaterialApp.router(
    theme: theme ?? CampusTheme.light(),
    locale: const Locale("id", "ID"),
    supportedLocales: const [Locale("id", "ID")],
    localizationsDelegates: GlobalMaterialLocalizations.delegates,
    routerConfig: router,
  ),
);

GoRouter _router({required bool demo}) => GoRouter(
  initialLocation: "/app/obrolan",
  routes: [
    GoRoute(
      path: "/app/obrolan",
      builder: (context, state) => const ChatScreen(),
      routes: [
        GoRoute(
          path: ":conversationId",
          builder: (context, state) => ChatThreadScreen(
            conversationId: state.pathParameters["conversationId"]!,
          ),
        ),
      ],
    ),
  ],
);

class _FixedAuthController extends AuthController {
  _FixedAuthController({required this.demo});
  final bool demo;

  @override
  AuthState build() => AuthState(isAuthenticated: true, isDemo: demo);
}
