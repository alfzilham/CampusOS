import "package:material_ui/material_ui.dart";

import "../../../core/widgets/async_panel.dart";

class StudyToolsScreen extends StatelessWidget {
  const StudyToolsScreen({super.key});

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text("Alat belajar")),
    body: const EmptyPanel(
      title: "Alat belajar belum tersedia",
      body: "Alat belajar akan tersedia setelah sumber materi resmi dan kebijakan penggunaannya disetujui.",
      icon: Icons.auto_awesome_outlined,
    ),
  );
}

class StudyToolScreen extends StatelessWidget {
  const StudyToolScreen({super.key, required this.toolId});

  final String toolId;

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text("Alat belajar")),
    body: const EmptyPanel(
      title: "Alat ini belum tersedia",
      body: "Materi contoh tidak ditampilkan di aplikasi produksi.",
      icon: Icons.auto_awesome_outlined,
    ),
  );
}
