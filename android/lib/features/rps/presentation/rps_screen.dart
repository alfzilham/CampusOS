import "package:material_ui/material_ui.dart";

import "../../../core/widgets/async_panel.dart";

class RpsScreen extends StatelessWidget {
  const RpsScreen({super.key});

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text("RPS")),
    body: const EmptyPanel(
      title: "RPS belum tersedia",
      body: "Rencana pembelajaran semester akan tampil setelah kelas dan sumber RPS-nya tersedia.",
      icon: Icons.description_outlined,
    ),
  );
}
