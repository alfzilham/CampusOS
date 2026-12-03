import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";

import "../../../core/theme/campus_theme.dart";
import "../../../core/widgets/async_panel.dart";
import "../../auth/presentation/auth_controller.dart";
import "../domain/explore_course.dart";

class ExploreScreen extends ConsumerStatefulWidget {
  const ExploreScreen({super.key});

  @override
  ConsumerState<ExploreScreen> createState() => _ExploreScreenState();
}

class _ExploreScreenState extends ConsumerState<ExploreScreen> {
  final _searchController = TextEditingController();

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (!ref.watch(authControllerProvider).isDemo) {
      return Scaffold(
        appBar: AppBar(title: const Text("Jelajah")),
        body: const EmptyPanel(
          title: "Katalog aktif belum tersedia",
          body: "Sumber kelas Kelas Merdeka dan SPADA belum diputuskan. Contoh katalog hanya tersedia dalam mode demo.",
          icon: Icons.explore_outlined,
        ),
      );
    }

    final results = ExploreCatalogue.search(_searchController.text);
    final grouped = {
      for (final group in ExploreGroup.values)
        group: results.where((course) => course.group == group).toList(),
    };

    return Scaffold(
      appBar: AppBar(title: const Text("Jelajah")),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
        children: [
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: Theme.of(context).colorScheme.secondaryContainer,
              borderRadius: BorderRadius.circular(12),
            ),
            child: const Row(
              children: [
                Icon(Icons.visibility_outlined, semanticLabel: "Katalog contoh"),
                SizedBox(width: 8),
                Expanded(child: Text("Contoh katalog · bukan kelas aktif")),
              ],
            ),
          ),
          const SizedBox(height: 16),
          TextField(
            controller: _searchController,
            decoration: InputDecoration(
              labelText: "Cari kelas contoh",
              hintText: "Judul atau penyelenggara",
              prefixIcon: const Icon(Icons.search),
              suffixIcon: _searchController.text.isEmpty
                  ? null
                  : IconButton(
                      tooltip: "Hapus pencarian",
                      onPressed: () {
                        _searchController.clear();
                        setState(() {});
                      },
                      icon: const Icon(Icons.close),
                    ),
              border: const OutlineInputBorder(),
            ),
            onChanged: (_) => setState(() {}),
          ),
          const SizedBox(height: 16),
          if (results.isEmpty)
            const EmptyPanel(
              title: "Kelas contoh tidak ditemukan",
              body: "Coba judul atau penyelenggara lain, misalnya statistika atau kalkulus.",
              icon: Icons.search_off_outlined,
            )
          else
            for (final group in ExploreGroup.values)
              if (grouped[group]!.isNotEmpty) ...[
                Text(
                  "${group.label} · ${grouped[group]!.length}",
                  style: Theme.of(context).textTheme.titleLarge?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  group.description,
                  style: TextStyle(color: Theme.of(context).extension<CampusColors>()!.muted),
                ),
                const SizedBox(height: 12),
                for (final course in grouped[group]!)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 12),
                    child: _ExploreCourseCard(course: course),
                  ),
                const SizedBox(height: 8),
              ],
        ],
      ),
    );
  }
}

class _ExploreCourseCard extends StatelessWidget {
  const _ExploreCourseCard({required this.course});

  final ExploreCourse course;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).extension<CampusColors>()!;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                Chip(
                  avatar: const Icon(Icons.explore_outlined, size: 18),
                  label: Text(course.group.label),
                  visualDensity: VisualDensity.compact,
                ),
                Chip(
                  avatar: const Icon(Icons.schedule_outlined, size: 18),
                  label: Text("${course.weeks} minggu"),
                  visualDensity: VisualDensity.compact,
                ),
              ],
            ),
            const SizedBox(height: 8),
            Text(
              course.title,
              style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 4),
            Text(course.provider, style: TextStyle(color: colors.muted)),
            const SizedBox(height: 12),
            SizedBox(
              width: double.infinity,
              height: 48,
              child: OutlinedButton.icon(
                onPressed: () => _showExploreDetails(context, course),
                icon: const Icon(Icons.info_outline),
                label: const Text("Lihat detail"),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

void _showExploreDetails(BuildContext context, ExploreCourse course) {
  showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    showDragHandle: true,
    builder: (context) => SafeArea(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(24, 8, 24, 24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              course.title,
              style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 8),
            Text("${course.group.label} · ${course.provider} · ${course.weeks} minggu"),
            const SizedBox(height: 20),
            Text(
              "Ini contoh kelas",
              style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 4),
            const Text(
              "Kartu ini hanya memperlihatkan bentuk katalog. Pendaftaran tidak dibuat dan tidak ada tautan ke situs penyelenggara.",
            ),
            const SizedBox(height: 12),
            const Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Icon(Icons.info_outline, size: 20),
                SizedBox(width: 8),
                Expanded(
                  child: Text(
                    "Untuk kelas Kelas Merdeka atau SPADA yang sebenarnya, ikuti informasi resmi dari program studi Anda.",
                  ),
                ),
              ],
            ),
            const SizedBox(height: 20),
            SizedBox(
              width: double.infinity,
              height: 48,
              child: FilledButton(
                onPressed: () => Navigator.of(context).pop(),
                child: const Text("Mengerti"),
              ),
            ),
          ],
        ),
      ),
    ),
  );
}
