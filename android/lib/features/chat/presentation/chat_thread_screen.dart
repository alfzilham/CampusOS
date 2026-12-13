import "package:material_ui/material_ui.dart";

import "../../../core/widgets/async_panel.dart";

class ChatThreadScreen extends StatelessWidget {
  const ChatThreadScreen({super.key, required this.conversationId});

  final String conversationId;

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text("Percakapan")),
    body: const EmptyPanel(
      title: "Percakapan belum tersedia",
      body: "Isi pesan akan tampil setelah fitur pesan dihubungkan ke API CampusOS.",
      icon: Icons.forum_outlined,
    ),
  );
}
