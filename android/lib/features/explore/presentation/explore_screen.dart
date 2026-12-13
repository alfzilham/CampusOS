import "package:material_ui/material_ui.dart";

import "../../../core/widgets/async_panel.dart";

class ExploreScreen extends StatelessWidget {
  const ExploreScreen({super.key});

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text("Jelajah")),
    body: const EmptyPanel(
      title: "Katalog aktif belum tersedia",
      body: "Sumber kelas Kelas Merdeka dan SPADA belum diputuskan.",
      icon: Icons.explore_outlined,
    ),
  );
}
