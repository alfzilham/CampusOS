import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";

import "../../../core/theme/campus_theme.dart";
import "../../../core/widgets/async_panel.dart";
import "../data/academic_records_repository.dart";
import "academic_async.dart";

class StudentCardScreen extends ConsumerWidget {
  const StudentCardScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final value = ref.watch(studentCardProvider);
    return Scaffold(
      appBar: AppBar(title: const Text("Kartu Mahasiswa")),
      body: academicAsync(
        value: value,
        onRetry: () => ref.invalidate(studentCardProvider),
        errorTitle: "Kartu mahasiswa belum dapat dimuat",
        notFound: const EmptyPanel(
          title: "Kartu belum tersedia",
          body: "Lengkapi profil akademik Anda di web CampusOS (onboarding) agar kartu mahasiswa dapat dibuat.",
          icon: Icons.badge_outlined,
        ),
        builder: (card) => ListView(
          padding: const EdgeInsets.all(16),
          children: [
            Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: CampusTheme.forest,
                borderRadius: BorderRadius.circular(24),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Row(
                    children: [
                      Icon(Icons.school_outlined, color: Colors.white),
                      SizedBox(width: 8),
                      Text(
                        "KARTU MAHASISWA",
                        style: TextStyle(color: Colors.white, fontWeight: FontWeight.w700),
                      ),
                    ],
                  ),
                  const SizedBox(height: 20),
                  Text(
                    card.name,
                    style: Theme.of(context).textTheme.titleLarge?.copyWith(color: Colors.white),
                  ),
                  const SizedBox(height: 4),
                  Text("NPM ${card.npm}", style: const TextStyle(color: Color(0xFFDAE7DE))),
                  const SizedBox(height: 16),
                  Text(
                    card.studyProgram,
                    style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w600),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    [
                      "Angkatan ${card.cohort}",
                      ?card.semesterLabel,
                    ].join(" · "),
                    style: const TextStyle(color: Color(0xFFDAE7DE)),
                  ),
                  const SizedBox(height: 20),
                  Row(
                    children: [
                      _CardChip(
                        label: card.status == "active" ? "Aktif" : "Tidak aktif",
                        icon: card.status == "active"
                            ? Icons.check_circle_outline
                            : Icons.pause_circle_outline,
                      ),
                      const SizedBox(width: 8),
                      if (card.validUntil case final valid?)
                        _CardChip(
                          label: "Berlaku s.d. ${formatDateOnly(valid)}",
                          icon: Icons.event_available_outlined,
                        ),
                    ],
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),
            Text(
              "Kartu ini hanya untuk identitas akademik di CampusOS dan bukan pengganti KTM resmi kampus.",
              textAlign: TextAlign.center,
              style: TextStyle(color: Theme.of(context).extension<CampusColors>()!.muted),
            ),
          ],
        ),
      ),
    );
  }
}

class _CardChip extends StatelessWidget {
  const _CardChip({required this.label, required this.icon});

  final String label;
  final IconData icon;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
    decoration: BoxDecoration(
      color: Colors.white.withValues(alpha: 0.14),
      borderRadius: BorderRadius.circular(20),
    ),
    child: Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 16, color: Colors.white),
        const SizedBox(width: 6),
        Text(label, style: const TextStyle(color: Colors.white)),
      ],
    ),
  );
}
