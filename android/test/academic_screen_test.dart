import "package:campusos/core/theme/campus_theme.dart";
import "package:campusos/core/widgets/async_panel.dart";
import "package:campusos/features/academic/data/academic_repository.dart";
import "package:campusos/features/academic/domain/academic_module.dart";
import "package:campusos/features/academic/data/academic_records_repository.dart";
import "package:campusos/features/academic/domain/academic_records.dart";
import "package:campusos/features/academic/presentation/academic_screen.dart";
import "package:campusos/features/home/domain/campus_models.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:flutter_test/flutter_test.dart";
import "package:go_router/go_router.dart";
import "package:material_ui/material_ui.dart";

void main() {
  testWidgets("hub and detail use API metadata", (tester) async {
    final repository = _FakeAcademicRepository(modules: [_serverModule]);
    final router = _router();
    await tester.pumpWidget(_app(router, repository: repository));
    await tester.pumpAndSettle();
    expect(find.text("KRS terhubung"), findsOneWidget);

    await tester.tap(find.text("KRS terhubung"));
    await tester.pumpAndSettle();
    expect(find.text("3 dari 24 SKS"), findsOneWidget);
    expect(find.text("Pemrograman Dasar"), findsOneWidget);
    router.dispose();
  });

  testWidgets("empty catalog and unknown module have a way back", (tester) async {
    final router = _router();
    await tester.pumpWidget(
      _app(router, repository: _FakeAcademicRepository(modules: const [])),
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
      await tester.pumpWidget(
        _app(
          router,
          theme: theme,
          repository: _FakeAcademicRepository(modules: [_serverModule]),
        ),
      );
      await tester.pumpAndSettle();
      await expectLater(tester, meetsGuideline(textContrastGuideline));
      await tester.tap(find.text("KRS terhubung"));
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

Widget _app(GoRouter router, {required AcademicRepository repository, ThemeData? theme}) =>
    ProviderScope(
      overrides: [
        academicRepositoryProvider.overrideWithValue(repository),
        krsProvider.overrideWith(
          (ref) async => Krs(
            semesterId: "semester-2026-1",
            totalSks: 3,
            maxSks: 24,
            enrollments: [
              Enrollment(
                id: "enrollment-1",
                status: "enrolled",
                enrolledAt: DateTime.utc(2026, 9, 1),
                offering: ClassOfferingSummary(
                  id: "offering-1",
                  semesterId: "semester-2026-1",
                  code: "IF101",
                  title: "Pemrograman Dasar",
                  section: "A",
                  sks: 3,
                  lecturerName: null,
                  room: null,
                  enrolledCount: 1,
                  archived: false,
                ),
              ),
            ],
          ),
        ),
        currentProfileProvider.overrideWith(
          (ref) async => const Profile(
            id: "user-1",
            name: "Mahasiswa Uji",
            email: "uji@kampus.ac.id",
            role: "student",
          ),
        ),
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
          builder: (context, state) =>
              AcademicModuleScreen(slug: state.pathParameters["moduleSlug"]!),
        ),
      ],
    ),
  ],
);

class _FakeAcademicRepository implements AcademicRepository {
  _FakeAcademicRepository({required this.modules});

  final List<AcademicModule> modules;

  @override
  Future<List<AcademicModule>> loadModules() async => modules;

  @override
  Future<AcademicModule?> loadModule({required String slug}) async =>
      modules.where((module) => module.slug == slug).firstOrNull;
}
