import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:go_router/go_router.dart";

import "../../../core/theme/campus_theme.dart";
import "../../../core/widgets/async_panel.dart";
import "../../classes/data/classes_repository.dart";
import "../../academic/data/academic_records_repository.dart";
import "../../academic/presentation/academic_async.dart";

class RpsScreen extends ConsumerWidget {
  const RpsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final classes = ref.watch(classCatalogProvider(false));
    return Scaffold(
      appBar: AppBar(title: const Text("RPS")),
      body: classes.when(
        loading: () =>
            const Center(child: CircularProgressIndicator(semanticsLabel: "Memuat kelas")),
        error: (error, _) => AsyncPanel(
          title: "Daftar kelas belum dapat dimuat",
          body: "Periksa koneksi internet, lalu coba lagi.",
          offline: true,
          onRetry: () => ref.invalidate(classCatalogProvider(false)),
        ),
        data: (items) => items.isEmpty
            ? const EmptyPanel(
                title: "Belum ada kelas",
                body: "RPS tampil per kelas yang Anda ikuti.",
                icon: Icons.description_outlined,
              )
            : ListView(
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
                children: [
                  Text(
                    "Pilih kelas untuk membaca RPS yang dipublikasikan.",
                    style: TextStyle(color: Theme.of(context).extension<CampusColors>()!.muted),
                  ),
                  const SizedBox(height: 12),
                  for (final course in items) ...[
                    Card(
                      child: ListTile(
                        minVerticalPadding: 12,
                        leading: const Icon(Icons.description_outlined),
                        title: Text("${course.code} · ${course.title}"),
                        subtitle: Text("${course.termLabel} · Kelas ${course.section}"),
                        trailing: const Icon(Icons.chevron_right),
                        onTap: () => context.push("/app/rps/${course.id}"),
                      ),
                    ),
                    const SizedBox(height: 8),
                  ],
                ],
              ),
      ),
    );
  }
}

class RpsDetailScreen extends ConsumerWidget {
  const RpsDetailScreen({super.key, required this.offeringId});

  final String offeringId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final value = ref.watch(rpsDocumentProvider(offeringId));
    final muted = Theme.of(context).extension<CampusColors>()!.muted;
    return Scaffold(
      appBar: AppBar(title: const Text("RPS")),
      body: academicAsync(
        value: value,
        onRetry: () => ref.invalidate(rpsDocumentProvider(offeringId)),
        errorTitle: "RPS belum dapat dimuat",
        isEmpty: (rps) => rps == null,
        empty: const EmptyPanel(
          title: "RPS belum dipublikasikan",
          body: "Dosen belum menerbitkan RPS untuk kelas ini.",
          icon: Icons.description_outlined,
        ),
        builder: (rps) {
          final document = rps!;
          return ListView(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
            children: [
              Text("Tujuan pembelajaran", style: Theme.of(context).textTheme.titleMedium),
              const SizedBox(height: 6),
              Text(document.objectives),
              const SizedBox(height: 16),
              Text("Rencana pertemuan", style: Theme.of(context).textTheme.titleMedium),
              const SizedBox(height: 8),
              for (final week in document.weeks)
                Card(
                  child: ListTile(
                    minVerticalPadding: 12,
                    leading: CircleAvatar(child: Text("${week.week}")),
                    title: Text(week.topic),
                    subtitle: Text(
                      [
                        ?week.method,
                        if (week.assessment case final assessment?) "Asesmen: $assessment",
                      ].join(" · "),
                    ),
                  ),
                ),
              if (document.references.isNotEmpty) ...[
                const SizedBox(height: 16),
                Text("Referensi", style: Theme.of(context).textTheme.titleMedium),
                const SizedBox(height: 6),
                for (final reference in document.references)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 4),
                    child: Text("• $reference"),
                  ),
              ],
              const SizedBox(height: 12),
              Text(
                "Diperbarui ${formatDateTime(document.updatedAt)}",
                textAlign: TextAlign.center,
                style: TextStyle(color: muted),
              ),
            ],
          );
        },
      ),
    );
  }
}
