import "package:material_ui/material_ui.dart";

import "../../../core/widgets/async_panel.dart";

class ContractsScreen extends StatelessWidget {
  const ContractsScreen({super.key});

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text("Kontrak kuliah")),
    body: const EmptyPanel(
      title: "Kontrak kuliah belum tersedia",
      body: "Kontrak per mata kuliah akan tampil setelah kelas dan sumber kontraknya tersedia.",
      icon: Icons.draw_outlined,
    ),
  );
}
