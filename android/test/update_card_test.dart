import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:flutter_test/flutter_test.dart";

import "package:campusos/features/update/data/update_service.dart";
import "package:campusos/features/update/presentation/update_card.dart";

Widget host(UpdateResult result) => ProviderScope(
  overrides: [updateCheckProvider.overrideWith((ref) async => result)],
  child: const MaterialApp(home: Scaffold(body: UpdateCard())),
);

AndroidRelease release() => AndroidRelease(
  version: "1.0.2",
  build: 3,
  minSupportedBuild: 2,
  url: Uri.parse("https://therealcampusos.vercel.app/a.apk"),
  sizeBytes: 1,
  sha256: "a" * 64,
  notes: const ["Perbaikan"],
);

void main() {
  testWidgets("shows an available update with download action", (tester) async {
    await tester.pumpWidget(host(UpdateResult(UpdateStatus.available, release: release())));
    await tester.pumpAndSettle();
    expect(find.text("Versi 1.0.2 tersedia"), findsOneWidget);
    expect(find.text("Unduh pembaruan"), findsOneWidget);
  });

  testWidgets("marks unsupported builds as required", (tester) async {
    await tester.pumpWidget(host(UpdateResult(UpdateStatus.required, release: release())));
    await tester.pumpAndSettle();
    expect(find.textContaining("Pembaruan wajib"), findsOneWidget);
  });

  testWidgets("unavailable is honest and retryable", (tester) async {
    await tester.pumpWidget(host(const UpdateResult(UpdateStatus.unavailable)));
    await tester.pumpAndSettle();
    expect(find.text("Informasi pembaruan belum tersedia."), findsOneWidget);
    expect(find.text("Coba lagi"), findsOneWidget);
  });
}
