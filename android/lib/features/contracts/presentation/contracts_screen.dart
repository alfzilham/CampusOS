import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:go_router/go_router.dart";

import "../../../core/theme/campus_theme.dart";
import "../../../core/widgets/async_panel.dart";
import "../../classes/data/classes_repository.dart";
import "../../academic/data/academic_records_repository.dart";
import "../../academic/presentation/academic_async.dart";

class ContractsScreen extends ConsumerWidget {
  const ContractsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final classes = ref.watch(classCatalogProvider(false));
    return Scaffold(
      appBar: AppBar(title: const Text("Kontrak kuliah")),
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
                body: "Kontrak kuliah tampil per kelas yang Anda ikuti.",
                icon: Icons.draw_outlined,
              )
            : ListView(
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
                children: [
                  Text(
                    "Pilih kelas untuk membaca kontrak yang dipublikasikan.",
                    style: TextStyle(color: Theme.of(context).extension<CampusColors>()!.muted),
                  ),
                  const SizedBox(height: 12),
                  for (final course in items) ...[
                    Card(
                      child: ListTile(
                        minVerticalPadding: 12,
                        leading: const Icon(Icons.draw_outlined),
                        title: Text("${course.code} · ${course.title}"),
                        subtitle: Text("${course.termLabel} · Kelas ${course.section}"),
                        trailing: const Icon(Icons.chevron_right),
                        onTap: () => context.push("/app/kontrak-kuliah/${course.id}"),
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

class ContractDetailScreen extends ConsumerWidget {
  const ContractDetailScreen({super.key, required this.offeringId});

  final String offeringId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final value = ref.watch(courseContractProvider(offeringId));
    final muted = Theme.of(context).extension<CampusColors>()!.muted;
    return Scaffold(
      appBar: AppBar(title: const Text("Kontrak kuliah")),
      body: academicAsync(
        value: value,
        onRetry: () => ref.invalidate(courseContractProvider(offeringId)),
        errorTitle: "Kontrak belum dapat dimuat",
        isEmpty: (contract) => contract == null,
        empty: const EmptyPanel(
          title: "Kontrak belum dipublikasikan",
          body: "Dosen belum menerbitkan kontrak untuk kelas ini.",
          icon: Icons.draw_outlined,
        ),
        builder: (contract) {
          final document = contract!;
          return ListView(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
            children: [
              Text(document.body),
              const SizedBox(height: 16),
              Text("Komponen penilaian", style: Theme.of(context).textTheme.titleMedium),
              const SizedBox(height: 8),
              for (final component in document.grading)
                Card(
                  child: ListTile(
                    leading: const Icon(Icons.percent_outlined),
                    title: Text(component.component),
                    trailing: Text("${component.weightPercent}%"),
                  ),
                ),
              const SizedBox(height: 8),
              Text(
                "Kehadiran minimum ${document.minAttendancePercent}%",
                style: Theme.of(context).textTheme.titleMedium,
              ),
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
