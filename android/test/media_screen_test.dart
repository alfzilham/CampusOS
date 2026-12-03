import "package:campusos/core/theme/campus_theme.dart";
import "package:campusos/features/auth/presentation/auth_controller.dart";
import "package:campusos/features/media/data/demo_media_provider.dart";
import "package:campusos/features/media/domain/media_file.dart";
import "package:campusos/features/media/presentation/media_screen.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:flutter_test/flutter_test.dart";
import "package:material_ui/material_ui.dart";

void main() {
  testWidgets("demo media can be searched, filtered, and previewed without downloading", (
    tester,
  ) async {
    await tester.pumpWidget(_app());
    await tester.pumpAndSettle();
    expect(find.text("laporan-praktikum-4.pdf"), findsOneWidget);
    expect(find.text("presentasi-kelompok.pptx"), findsOneWidget);

    await tester.enterText(find.byType(TextField), "papan-tulis");
    await tester.pumpAndSettle();
    expect(find.text("foto-papan-tulis.jpg"), findsOneWidget);
    expect(find.text("laporan-praktikum-4.pdf"), findsNothing);

    await tester.tap(find.byTooltip("Hapus pencarian"));
    await tester.pumpAndSettle();
    await tester.tap(find.byType(DropdownButtonFormField<MediaFileKind?>));
    await tester.pumpAndSettle();
    await tester.tap(find.text("PDF").last);
    await tester.pumpAndSettle();
    expect(find.text("laporan-praktikum-4.pdf"), findsOneWidget);
    expect(find.text("foto-papan-tulis.jpg"), findsNothing);

    await tester.tap(find.text("laporan-praktikum-4.pdf"));
    await tester.pumpAndSettle();
    expect(find.text("Pratinjau berkas contoh"), findsOneWidget);
    expect(
      find.text("Berkas contoh tidak bisa diunduh dan tidak disimpan di server."),
      findsOneWidget,
    );
    expect(find.text("Unduh"), findsNothing);
  });

  testWidgets("empty demo library and unmatched filter have guidance", (tester) async {
    await tester.pumpWidget(_app(files: const <MediaFile>[]));
    await tester.pumpAndSettle();
    expect(find.text("Belum ada media"), findsOneWidget);

    await tester.pumpWidget(_app());
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField), "file not found");
    await tester.pumpAndSettle();
    expect(find.text("Tidak ada berkas yang cocok"), findsOneWidget);
  });

  testWidgets("server mode reports the API gap without exposing demo files", (tester) async {
    await tester.pumpWidget(_app(demo: false));
    await tester.pumpAndSettle();
    expect(find.text("Media belum tersedia"), findsOneWidget);
    expect(find.textContaining("API media belum tersedia"), findsOneWidget);
    expect(find.text("laporan-praktikum-4.pdf"), findsNothing);
    expect(find.byType(DropdownButtonFormField<MediaFileKind?>), findsNothing);
  });

  testWidgets("media list and preview meet contrast in light and dark themes", (tester) async {
    for (final theme in [CampusTheme.light(), CampusTheme.dark()]) {
      await tester.pumpWidget(_app(theme: theme));
      await tester.pumpAndSettle();
      await expectLater(tester, meetsGuideline(textContrastGuideline));
      await tester.tap(find.text("laporan-praktikum-4.pdf"));
      await tester.pumpAndSettle();
      await expectLater(tester, meetsGuideline(textContrastGuideline));
      await tester.tap(find.text("Tutup"));
      await tester.pumpAndSettle();
    }
  });
}

Widget _app({
  bool demo = true,
  List<MediaFile>? files,
  ThemeData? theme,
}) => ProviderScope(
  overrides: [
    authControllerProvider.overrideWith(() => _FixedAuthController(demo: demo)),
    demoMediaFilesProvider.overrideWithValue(files ?? demoMediaFiles),
  ],
  child: MaterialApp(
    theme: theme ?? CampusTheme.light(),
    locale: const Locale("id", "ID"),
    supportedLocales: const [Locale("id", "ID")],
    localizationsDelegates: GlobalMaterialLocalizations.delegates,
    home: const MediaScreen(),
  ),
);

class _FixedAuthController extends AuthController {
  _FixedAuthController({required this.demo});
  final bool demo;

  @override
  AuthState build() => AuthState(isAuthenticated: true, isDemo: demo);
}
