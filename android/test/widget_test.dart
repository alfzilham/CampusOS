import "package:flutter_test/flutter_test.dart";
import "package:material_ui/material_ui.dart";

import "package:campusos/core/theme/campus_theme.dart";
import "package:campusos/core/widgets/async_panel.dart";

void main() {
  testWidgets("empty state has a clear heading and explanation", (tester) async {
    await tester.pumpWidget(
      MaterialApp(
        theme: CampusTheme.light(),
        home: const Scaffold(
          body: EmptyPanel(title: "Belum ada tugas", body: "Tugas baru akan muncul di sini."),
        ),
      ),
    );

    expect(find.text("Belum ada tugas"), findsOneWidget);
    expect(find.text("Tugas baru akan muncul di sini."), findsOneWidget);
  });
}
