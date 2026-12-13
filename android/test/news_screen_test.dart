import "package:campusos/core/theme/campus_theme.dart";
import "package:campusos/features/news/presentation/news_screen.dart";
import "package:flutter_test/flutter_test.dart";
import "package:material_ui/material_ui.dart";

void main() {
  testWidgets("news screen states that the source is unavailable", (tester) async {
    await tester.pumpWidget(MaterialApp(theme: CampusTheme.light(), home: const NewsScreen()));

    expect(find.text("Sumber berita resmi belum tersedia"), findsOneWidget);
  });

  testWidgets("news detail does not show sample articles", (tester) async {
    await tester.pumpWidget(
      MaterialApp(
        theme: CampusTheme.light(),
        home: const NewsDetailScreen(articleId: "b1"),
      ),
    );

    expect(find.text("Sumber berita resmi belum tersedia"), findsOneWidget);
  });
}
