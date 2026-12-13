import "package:material_ui/material_ui.dart";

import "../../../core/widgets/async_panel.dart";

class ChatScreen extends StatelessWidget {
  const ChatScreen({super.key});

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text("Pesan")),
    body: const EmptyPanel(
      title: "Pesan belum tersedia",
      body: "Percakapan akan tersedia setelah fitur pesan dihubungkan ke API CampusOS.",
      icon: Icons.forum_outlined,
    ),
  );
}
