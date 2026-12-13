import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";

import "../../../core/theme/campus_theme.dart";
import "../../../core/widgets/async_panel.dart";
import "../data/academic_records_repository.dart";
import "academic_async.dart";

class KhsScreen extends ConsumerWidget {
  const KhsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final value = ref.watch(khsProvider);
    final muted = Theme.of(context).extension<CampusColors>()!.muted;
    return Scaffold(
      appBar: AppBar(title: const Text("KHS")),
      body: academicAsync(
        value: value,
        onRetry: () => ref.invalidate(khsProvider),
        errorTitle: "KHS belum dapat dimuat",
        isEmpty: (khs) => khs.semesters.isEmpty,
        empty: const EmptyPanel(
          title: "Belum ada nilai",
          body: "Nilai yang sudah dipublikasikan akan muncul di sini.",
          icon: Icons.description_outlined,
        ),
        builder: (khs) => ListView(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
          children: [
            Row(
              children: [
                Expanded(
                  child: _StatCard(
                    label: "IPK",
                    value: khs.ipk?.toStringAsFixed(2) ?? "–",
                    icon: Icons.grade_outlined,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: _StatCard(
                    label: "Total SKS",
                    value: "${khs.totalSks}",
                    icon: Icons.stacked_bar_chart_outlined,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),
            for (final semester in khs.semesters) ...[
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        semester.semesterLabel,
                        style: Theme.of(context).textTheme.titleMedium?.copyWith(
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        "${semester.sks} SKS · IPS ${semester.ips?.toStringAsFixed(2) ?? "–"}",
                        style: TextStyle(color: muted),
                      ),
                      const Divider(height: 20),
                      for (final item in semester.items)
                        Padding(
                          padding: const EdgeInsets.symmetric(vertical: 4),
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text("${item.code} · ${item.title}"),
                                    Text(
                                      "${item.sks} SKS · Nilai ${item.score?.toStringAsFixed(1) ?? "–"}",
                                      style: TextStyle(color: muted),
                                    ),
                                  ],
                                ),
                              ),
                              Text(
                                item.letter ?? "–",
                                style: Theme.of(context).textTheme.titleMedium?.copyWith(
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ],
                          ),
                        ),
                    ],
                  ),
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

class _StatCard extends StatelessWidget {
  const _StatCard({required this.label, required this.value, required this.icon});

  final String label;
  final String value;
  final IconData icon;

  @override
  Widget build(BuildContext context) => Card(
    child: Padding(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, color: Theme.of(context).colorScheme.primary),
          const SizedBox(height: 8),
          Text(value, style: Theme.of(context).textTheme.headlineSmall),
          Text(label),
        ],
      ),
    ),
  );
}
