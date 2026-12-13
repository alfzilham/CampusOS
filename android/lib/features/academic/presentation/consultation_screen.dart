import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";

import "../../../core/theme/campus_theme.dart";
import "../../../core/widgets/async_panel.dart";
import "../data/academic_records_repository.dart";
import "../domain/academic_records.dart";
import "academic_async.dart";

class ConsultationScreen extends ConsumerWidget {
  const ConsultationScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final value = ref.watch(consultationsProvider);
    return Scaffold(
      appBar: AppBar(title: const Text("Konsultasi Akademik")),
      body: academicAsync(
        value: value,
        onRetry: () => ref.invalidate(consultationsProvider),
        errorTitle: "Konsultasi belum dapat dimuat",
        isEmpty: (items) => items.isEmpty,
        empty: const EmptyPanel(
          title: "Belum ada konsultasi",
          body: "Permintaan konsultasi dengan dosen wali akan muncul di sini.",
          icon: Icons.forum_outlined,
        ),
        builder: (items) => ListView(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
          children: [
            for (final item in items) ...[
              _ConsultationCard(consultation: item),
              const SizedBox(height: 8),
            ],
            const SizedBox(height: 8),
            Text(
              "Pengajuan dan pembatalan konsultasi dilakukan di web CampusOS.",
              textAlign: TextAlign.center,
              style: TextStyle(color: Theme.of(context).extension<CampusColors>()!.muted),
            ),
          ],
        ),
      ),
    );
  }
}

class _ConsultationCard extends StatelessWidget {
  const _ConsultationCard({required this.consultation});

  final Consultation consultation;

  @override
  Widget build(BuildContext context) {
    final muted = Theme.of(context).extension<CampusColors>()!.muted;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    consultation.topic,
                    style: Theme.of(context).textTheme.titleMedium,
                  ),
                ),
                Chip(
                  label: Text(_statusLabel(consultation.status)),
                  visualDensity: VisualDensity.compact,
                ),
              ],
            ),
            const SizedBox(height: 6),
            Text(consultation.message),
            const SizedBox(height: 8),
            Text(
              [
                if (consultation.advisorName case final advisor?) "Dosen wali: $advisor",
                if (consultation.scheduledAt case final scheduled?)
                  "Jadwal: ${formatDateTime(scheduled)}",
              ].join(" · "),
              style: TextStyle(color: muted),
            ),
            if (consultation.advisorNote case final note?) ...[
              const SizedBox(height: 6),
              Text("Catatan: $note", style: TextStyle(color: muted)),
            ],
          ],
        ),
      ),
    );
  }
}

String _statusLabel(String status) => switch (status) {
  "requested" => "Diajukan",
  "scheduled" => "Terjadwal",
  "completed" => "Selesai",
  "cancelled" => "Dibatalkan",
  _ => status,
};
