import "package:material_ui/material_ui.dart";

import "../../../core/widgets/async_panel.dart";

class MediaScreen extends StatelessWidget {
  const MediaScreen({super.key});

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text("Media")),
    body: const EmptyPanel(
      title: "Media belum tersedia",
      body: "Daftar berkas dan unggahan akan tersedia setelah fitur media dihubungkan ke API CampusOS.",
      icon: Icons.folder_open_outlined,
    ),
  );
}
