import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";

import "../../../core/theme/campus_theme.dart";
import "../../../core/widgets/async_panel.dart";
import "../data/academic_records_repository.dart";
import "../domain/academic_records.dart";
import "academic_async.dart";

class FinalProjectScreen extends ConsumerWidget {
  const FinalProjectScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final value = ref.watch(finalProjectProvider);
    final muted = Theme.of(context).extension<CampusColors>()!.muted;
    return Scaffold(
      appBar: AppBar(title: const Text("Tugas Akhir")),
      body: academicAsync(
        value: value,
        onRetry: () => ref.invalidate(finalProjectProvider),
        errorTitle: "Data tugas akhir belum dapat dimuat",
        isEmpty: (project) => project == null,
        empty: const EmptyPanel(
          title: "Belum ada tugas akhir",
          body: "Proposal, keputusan pembimbing dan catatan bimbingan akan muncul di sini.",
          icon: Icons.school_outlined,
        ),
        builder: (project) => project == null
            ? const SizedBox.shrink()
            : ListView(
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
                children: [
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Expanded(
                                child: Text(
                                  project.title,
                                  style: Theme.of(context).textTheme.titleLarge,
                                ),
                              ),
                              Chip(
                                label: Text(_statusLabel(project.status)),
                                visualDensity: VisualDensity.compact,
                              ),
                            ],
                          ),
                          const SizedBox(height: 8),
                          Text(project.abstract),
                          const SizedBox(height: 8),
                          Text(
                            [
                              if (project.supervisorName case final supervisor?)
                                "Pembimbing: $supervisor",
                            ].join(" · "),
                            style: TextStyle(color: muted),
                          ),
                          if (project.decisionNote case final note?) ...[
                            const SizedBox(height: 6),
                            Text("Catatan keputusan: $note", style: TextStyle(color: muted)),
                          ],
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  Text("Catatan bimbingan", style: Theme.of(context).textTheme.titleMedium),
                  const SizedBox(height: 8),
                  if (project.logs.isEmpty)
                    const EmptyPanel(
                      title: "Belum ada catatan",
                      body: "Catatan bimbingan dari mahasiswa dan pembimbing akan muncul di sini.",
                      icon: Icons.history_edu_outlined,
                    )
                  else
                    for (final log in project.logs) ...[
                      _LogCard(log: log),
                      const SizedBox(height: 8),
                    ],
                  const SizedBox(height: 8),
                  Text(
                    "Pengajuan proposal dan penambahan catatan dilakukan di web CampusOS.",
                    textAlign: TextAlign.center,
                    style: TextStyle(color: muted),
                  ),
                ],
              ),
      ),
    );
  }
}

class _LogCard extends StatelessWidget {
  const _LogCard({required this.log});

  final FinalProjectLog log;

  @override
  Widget build(BuildContext context) => Card(
    child: ListTile(
      minVerticalPadding: 14,
      leading: CircleAvatar(
        child: Icon(log.authorRole == "supervisor" ? Icons.person_outline : Icons.edit_note),
      ),
      title: Text(log.summary),
      subtitle: Text(
        "${formatDateOnly(log.entryDate)} · ${log.authorRole == "supervisor" ? "Pembimbing" : "Mahasiswa"}",
      ),
    ),
  );
}

String _statusLabel(String status) => switch (status) {
  "proposed" => "Diajukan",
  "approved" => "Disetujui",
  "completed" => "Selesai",
  "rejected" => "Ditolak",
  _ => status,
};
