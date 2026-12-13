import "package:campusos/core/theme/campus_theme.dart";
import "package:campusos/features/chat/presentation/chat_screen.dart";
import "package:campusos/features/chat/presentation/chat_thread_screen.dart";
import "package:flutter_test/flutter_test.dart";
import "package:material_ui/material_ui.dart";

void main() {
  testWidgets("chat screen states that messages are unavailable", (tester) async {
    await tester.pumpWidget(MaterialApp(theme: CampusTheme.light(), home: const ChatScreen()));

    expect(find.text("Pesan belum tersedia"), findsOneWidget);
  });

  testWidgets("chat thread states that the conversation is unavailable", (tester) async {
    await tester.pumpWidget(
      MaterialApp(
        theme: CampusTheme.light(),
        home: const ChatThreadScreen(conversationId: "conversation-1"),
      ),
    );

    expect(find.text("Percakapan belum tersedia"), findsOneWidget);
  });
}
