import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";

import "../../../core/widgets/async_panel.dart";
import "../../auth/presentation/auth_controller.dart";
import "../domain/assistant_lab_course.dart";
import "assistant_lab_gate.dart";

class AssistantScheduleScreen extends ConsumerWidget {
  const AssistantScheduleScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) => AssistantLabGate(
    title: "Jadwal asisten lab",
    child: Scaffold(
      appBar: AppBar(title: const Text("Jadwal asisten lab")),
      body: ref.watch(authControllerProvider).isDemo
          ? const _DemoAssistantSchedule()
          : const _UnavailableAssistantSchedule(),
    ),
  );
}

class _DemoAssistantSchedule extends StatelessWidget {
  const _DemoAssistantSchedule();

  @override
  Widget build(BuildContext context) => ListView(
    padding: const EdgeInsets.all(16),
    children: [
      const _DemoNotice(
        text: "Jadwal pendampingan ini hanya contoh dan tidak berasal dari penugasan kampus.",
      ),
      const SizedBox(height: 16),
      Text("2026/2027 Ganjil", style: Theme.of(context).textTheme.titleLarge),
      const SizedBox(height: 12),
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
                const SizedBox(height: 12),
                Text("Status pertemuan", style: Theme.of(context).textTheme.labelMedium),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    for (var index = 0; index < course.meetings.length; index++)
                      _MeetingStatus(number: index + 1, status: course.meetings[index]),
                  ],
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

class _UnavailableAssistantSchedule extends StatelessWidget {
  const _UnavailableAssistantSchedule();

  @override
  Widget build(BuildContext context) => ListView(
    padding: EdgeInsets.all(16),
    children: [
      EmptyPanel(
        title: "Jadwal pendampingan belum tersedia",
        body: "API penugasan Asisten lab belum tersedia. Data jadwal hanya ditampilkan dalam mode demo.",
        icon: Icons.event_busy_outlined,
      ),
    ],
  );
}

class _DemoNotice extends StatelessWidget {
  const _DemoNotice({required this.text});

  final String text;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.all(12),
    decoration: BoxDecoration(
      color: Theme.of(context).colorScheme.secondaryContainer,
      borderRadius: BorderRadius.circular(12),
    ),
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Icon(Icons.visibility_outlined, semanticLabel: "Data contoh"),
        const SizedBox(width: 8),
        Expanded(child: Text(text)),
      ],
    ),
  );
}

class _MeetingStatus extends StatelessWidget {
  const _MeetingStatus({required this.number, required this.status});

  final int number;
  final AssistantPresence status;

  @override
  Widget build(BuildContext context) {
    final label = switch (status) {
      AssistantPresence.present => "Masuk",
      AssistantPresence.absent => "Tidak masuk",
      AssistantPresence.upcoming => "Belum masuk",
    };
    final color = switch (status) {
      AssistantPresence.present => Theme.of(context).colorScheme.primaryContainer,
      AssistantPresence.absent => Theme.of(context).colorScheme.errorContainer,
      AssistantPresence.upcoming => Theme.of(context).colorScheme.surfaceContainerHighest,
    };
    final iconColor = switch (status) {
      AssistantPresence.present => Theme.of(context).colorScheme.onPrimaryContainer,
      AssistantPresence.absent => Theme.of(context).colorScheme.onErrorContainer,
      AssistantPresence.upcoming => Theme.of(context).colorScheme.onSurfaceVariant,
    };
    return Semantics(
      label: "Pertemuan $number: $label",
      child: Chip(
        avatar: Icon(
          switch (status) {
            AssistantPresence.present => Icons.check_circle_outline,
            AssistantPresence.absent => Icons.cancel_outlined,
            AssistantPresence.upcoming => Icons.schedule_outlined,
          },
          size: 18,
          color: iconColor,
        ),
        label: Text("$number · $label"),
        backgroundColor: color,
      ),
    );
  }
}
