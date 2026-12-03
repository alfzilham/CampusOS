import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";

import "../../../core/widgets/async_panel.dart";
import "../../auth/presentation/auth_controller.dart";
import "../domain/assistant_lab_course.dart";
import "assistant_lab_gate.dart";

class AssistantAttendanceScreen extends ConsumerWidget {
  const AssistantAttendanceScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) => AssistantLabGate(
    title: "Absensi asisten lab",
    child: Scaffold(
      appBar: AppBar(title: const Text("Absensi asisten lab")),
      body: ref.watch(authControllerProvider).isDemo
          ? const _DemoAssistantAttendance()
          : const _UnavailableAssistantAttendance(),
    ),
  );
}

class _DemoAssistantAttendance extends StatelessWidget {
  const _DemoAssistantAttendance();

  @override
  Widget build(BuildContext context) => ListView(
    padding: const EdgeInsets.all(16),
    children: [
      Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: Theme.of(context).colorScheme.secondaryContainer,
          borderRadius: BorderRadius.circular(12),
        ),
        child: const Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(Icons.visibility_outlined, semanticLabel: "Data contoh"),
            SizedBox(width: 8),
            Expanded(
              child: Text(
                "Riwayat berikut hanya simulasi. Tidak ada presensi yang dikirim atau dicatat oleh kampus.",
              ),
            ),
          ],
        ),
      ),
      const SizedBox(height: 16),
      for (final course in assistantLabCourses) ...[
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(course.code, style: Theme.of(context).textTheme.labelLarge),
                const SizedBox(height: 4),
                Text(course.title, style: Theme.of(context).textTheme.titleMedium),
                const SizedBox(height: 16),
                Row(
                  children: [
                    Icon(Icons.fact_check_outlined, color: Theme.of(context).colorScheme.primary),
                    const SizedBox(width: 8),
                    Text(
                      "${course.presentCount} dari ${course.meetings.length} pertemuan: hadir",
                      style: Theme.of(context).textTheme.titleSmall,
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Text(
                  "${course.meetings.where((state) => state == AssistantPresence.absent).length} tidak masuk · "
                  "${course.meetings.where((state) => state == AssistantPresence.upcoming).length} belum berlangsung",
                  style: Theme.of(context).textTheme.bodyMedium,
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),
      ],
    ],
  );
}

class _UnavailableAssistantAttendance extends StatelessWidget {
  const _UnavailableAssistantAttendance();

  @override
  Widget build(BuildContext context) => ListView(
    padding: EdgeInsets.all(16),
    children: [
      EmptyPanel(
        title: "Data presensi asisten belum tersedia",
        body: "API riwayat presensi asisten belum tersedia. Gunakan sistem kampus untuk presensi resmi; aplikasi ini tidak mengirim tindakan presensi.",
        icon: Icons.fact_check_outlined,
      ),
    ],
  );
}
