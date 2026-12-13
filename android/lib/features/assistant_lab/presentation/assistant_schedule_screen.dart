import "package:material_ui/material_ui.dart";

import "../../../core/widgets/async_panel.dart";
import "assistant_lab_gate.dart";

class AssistantScheduleScreen extends StatelessWidget {
  const AssistantScheduleScreen({super.key});

  @override
  Widget build(BuildContext context) => AssistantLabGate(
    title: "Jadwal asisten lab",
    child: Scaffold(
      appBar: AppBar(title: const Text("Jadwal asisten lab")),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: const [
          EmptyPanel(
            title: "Jadwal pendampingan belum tersedia",
            body: "API penugasan Asisten lab belum tersedia, sehingga jadwal pendampingan belum dapat ditampilkan.",
            icon: Icons.event_busy_outlined,
          ),
        ],
      ),
    ),
  );
}
