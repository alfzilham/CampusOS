import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";

import "../../../core/theme/campus_theme.dart";
import "../../../core/widgets/async_panel.dart";
import "../data/academic_records_repository.dart";
import "../domain/academic_records.dart";
import "academic_async.dart";

class KrsScreen extends ConsumerWidget {
  const KrsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final value = ref.watch(krsProvider);
    return Scaffold(
      appBar: AppBar(title: const Text("KRS")),
      body: academicAsync(
        value: value,
        onRetry: () => ref.invalidate(krsProvider),
        errorTitle: "KRS belum dapat dimuat",
        isEmpty: (krs) => krs.enrollments.isEmpty,
        empty: const EmptyPanel(
          title: "Belum ada kelas di KRS",
          body: "Kelas yang Anda ambil pada semester ini akan muncul di sini.",
          icon: Icons.assignment_outlined,
        ),
        builder: (krs) => ListView(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
          children: [
            Card(
              color: Theme.of(context).colorScheme.primaryContainer,
              child: ListTile(
                minVerticalPadding: 16,
                leading: const Icon(Icons.fact_check_outlined),
                title: Text("${krs.totalSks} dari ${krs.maxSks} SKS"),
                subtitle: const Text("Beban studi semester ini (baca-saja)"),
              ),
            ),
            const SizedBox(height: 12),
            for (final enrollment in krs.enrollments) ...[
              _EnrollmentCard(enrollment: enrollment),
              const SizedBox(height: 8),
            ],
            const SizedBox(height: 8),
            Text(
              "Pengambilan dan pembatalan kelas dilakukan di web CampusOS selama masa KRS.",
              textAlign: TextAlign.center,
              style: TextStyle(color: Theme.of(context).extension<CampusColors>()!.muted),
            ),
          ],
        ),
      ),
    );
  }
}

class _EnrollmentCard extends StatelessWidget {
  const _EnrollmentCard({required this.enrollment});

  final Enrollment enrollment;

  @override
  Widget build(BuildContext context) {
    final offering = enrollment.offering;
    final muted = Theme.of(context).extension<CampusColors>()!.muted;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              "${offering.code} · Kelas ${offering.section} · ${offering.sks} SKS",
              style: TextStyle(color: muted, fontWeight: FontWeight.w600),
            ),
            const SizedBox(height: 4),
            Text(offering.title, style: Theme.of(context).textTheme.titleMedium),
            if (offering.lecturerName case final lecturer?) ...[
              const SizedBox(height: 6),
              Text("Dosen: $lecturer"),
            ],
            if (offering.room case final room?) Text("Ruang: $room"),
            const SizedBox(height: 8),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                Chip(
                  label: Text(enrollment.status == "enrolled" ? "Diambil" : "Dibatalkan"),
                  visualDensity: VisualDensity.compact,
                ),
                Chip(
                  label: Text("${offering.enrolledCount} peserta"),
                  visualDensity: VisualDensity.compact,
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
