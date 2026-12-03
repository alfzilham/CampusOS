import "package:campusos/core/theme/campus_theme.dart";
import "package:campusos/core/widgets/async_panel.dart";
import "package:campusos/features/academic/data/academic_repository.dart";
import "package:campusos/features/academic/domain/academic_module.dart";
import "package:campusos/features/academic/presentation/academic_screen.dart";
import "package:campusos/features/auth/presentation/auth_controller.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:flutter_test/flutter_test.dart";
import "package:go_router/go_router.dart";
import "package:material_ui/material_ui.dart";

void main() {
  testWidgets("demo hub lists shortcuts and opens an explicit placeholder", (tester) async {
    final router = _router();
    await tester.pumpWidget(_app(router));
    await tester.pumpAndSettle();
    expect(find.text("MyAcademic"), findsOneWidget);
    expect(
      find.text(
        "Pintasan ini hanya metadata. Isi setiap modul belum tersedia dan bukan integrasi resmi kampus.",
      ),
      findsOneWidget,
    );
    expect(find.text("Presensi QR Code"), findsOneWidget);
    await tester.dragUntilVisible(
      find.text("Kalender Akademik"),
      find.byType(ListView),
      const Offset(0, -300),
    );
    expect(find.text("Kalender Akademik"), findsOneWidget);

    await tester.dragUntilVisible(
      find.text("Kartu Mahasiswa"),
      find.byType(ListView),
      const Offset(0, 300),
    );
    await tester.tap(find.text("Kartu Mahasiswa"));
    await tester.pumpAndSettle();
    expect(find.text("Kartu Mahasiswa · pintasan saja"), findsOneWidget);
    expect(find.text("Tampilan modul belum tersedia"), findsOneWidget);
    await tester.tap(find.text("Kembali ke MyAcademic"));
    await tester.pumpAndSettle();
    await tester.drag(find.byType(ListView), const Offset(0, 600));
    await tester.pumpAndSettle();
    expect(find.text("Presensi QR Code"), findsOneWidget);
    router.dispose();
  });

  testWidgets("server hub and detail use API metadata without demo labels", (tester) async {
    final repository = _FakeAcademicRepository(modules: [_serverModule]);
    final router = _router();
    await tester.pumpWidget(_app(router, demo: false, repository: repository));
    await tester.pumpAndSettle();
    expect(find.text("KRS terhubung"), findsOneWidget);
    expect(find.text("Data contoh hanya tersedia dalam mode demo"), findsNothing);

    await tester.tap(find.text("KRS terhubung"));
    await tester.pumpAndSettle();
    expect(find.text("KRS terhubung · pintasan saja"), findsOneWidget);
    expect(find.textContaining("integrasi resmi belum tersedia."), findsOneWidget);
    router.dispose();
  });

  testWidgets("empty catalog and unknown module have a way back", (tester) async {
    final router = _router();
    await tester.pumpWidget(
      _app(router, demo: false, repository: _FakeAcademicRepository(modules: const [])),
    );
    await tester.pumpAndSettle();
    expect(find.text("Belum ada modul akademik"), findsOneWidget);
    router.go("/app/akademik/unknown-module");
    await tester.pumpAndSettle();
    expect(find.text("Modul tidak ditemukan"), findsOneWidget);
    await tester.tap(find.text("Kembali ke MyAcademic"));
    await tester.pumpAndSettle();
    expect(find.text("Belum ada modul akademik"), findsOneWidget);
    router.dispose();
  });

  testWidgets("offline error can be retried", (tester) async {
    var retried = false;
    await tester.pumpWidget(
      MaterialApp(
        theme: CampusTheme.light(),
        home: Scaffold(
          body: AsyncPanel(
            title: "Daftar modul belum dapat dimuat",
            body: "Periksa koneksi internet atau pastikan server sedang berjalan.",
            offline: true,
            onRetry: () => retried = true,
          ),
        ),
      ),
    );
    expect(find.text("Daftar modul belum dapat dimuat"), findsOneWidget);
    expect(find.byIcon(Icons.wifi_off_rounded), findsOneWidget);
    await tester.tap(find.text("Coba lagi"));
    expect(retried, isTrue);
  });

  testWidgets("module list and details meet contrast in both themes", (tester) async {
    for (final theme in [CampusTheme.light(), CampusTheme.dark()]) {
      final router = _router();
      await tester.pumpWidget(_app(router, theme: theme));
      await tester.pumpAndSettle();
      await expectLater(tester, meetsGuideline(textContrastGuideline));
      await tester.dragUntilVisible(
        find.text("Kartu Mahasiswa"),
        find.byType(ListView),
        const Offset(0, 300),
      );
      await tester.tap(find.text("Kartu Mahasiswa"));
      await tester.pumpAndSettle();
      await expectLater(tester, meetsGuideline(textContrastGuideline));
      router.dispose();
    }
  });
}

final _serverModule = AcademicModule(
  slug: "krs",
  title: "KRS terhubung",
  description: "Metadata resmi dari API CampusOS.",
  icon: "ClipboardList",
);

Widget _app(
  GoRouter router, {
  bool demo = true,
  AcademicRepository? repository,
  ThemeData? theme,
}) => ProviderScope(
  overrides: [
    authControllerProvider.overrideWith(() => _FixedAuthController(demo: demo)),
    if (repository != null) academicRepositoryProvider.overrideWithValue(repository),
  ],
  child: MaterialApp.router(
    theme: theme ?? CampusTheme.light(),
    locale: const Locale("id", "ID"),
    supportedLocales: const [Locale("id", "ID")],
    localizationsDelegates: GlobalMaterialLocalizations.delegates,
    routerConfig: router,
  ),
);

GoRouter _router() => GoRouter(
  initialLocation: "/app/akademik",
  routes: [
    GoRoute(
      path: "/app/akademik",
      builder: (context, state) => const AcademicScreen(),
      routes: [
        GoRoute(
          path: ":moduleSlug",
          builder: (context, state) => AcademicModuleScreen(
            slug: state.pathParameters["moduleSlug"]!,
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

class _FakeAcademicRepository implements AcademicRepository {
  _FakeAcademicRepository({required this.modules});

  final List<AcademicModule> modules;

  @override
  Future<List<AcademicModule>> loadModules({required bool isDemo}) async => modules;

  @override
  Future<AcademicModule?> loadModule({required String slug, required bool isDemo}) async =>
      modules.where((module) => module.slug == slug).firstOrNull;
}
