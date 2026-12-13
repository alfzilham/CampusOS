import "package:material_ui/material_ui.dart";

import "../../../core/widgets/async_panel.dart";
import "assistant_lab_gate.dart";

class AssistantAttendanceScreen extends StatelessWidget {
  const AssistantAttendanceScreen({super.key});

  @override
  Widget build(BuildContext context) => AssistantLabGate(
    title: "Absensi asisten lab",
    child: Scaffold(
      appBar: AppBar(title: const Text("Absensi asisten lab")),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: const [
          EmptyPanel(
            title: "Data presensi asisten belum tersedia",
            body: "API riwayat presensi asisten belum tersedia. Gunakan sistem kampus untuk presensi resmi; aplikasi ini tidak mengirim tindakan presensi.",
            icon: Icons.fact_check_outlined,
          ),
        ],
      ),
    ),
  );
}
