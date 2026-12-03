import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";

import "../../../core/theme/campus_theme.dart";
import "../../../core/widgets/async_panel.dart";
import "../../auth/presentation/auth_controller.dart";
import "../domain/rps_catalogue.dart";
import "../domain/rps_document.dart";

class RpsScreen extends ConsumerStatefulWidget {
  const RpsScreen({super.key});

  @override
  ConsumerState<RpsScreen> createState() => _RpsScreenState();
}

class _RpsScreenState extends ConsumerState<RpsScreen> {
  final _searchController = TextEditingController();
  String _selectedTerm = rpsDemoTerms.firstWhere((term) => term.active).id;
  String _appliedTerm = rpsDemoTerms.firstWhere((term) => term.active).id;
  int _page = 0;

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (!ref.watch(authControllerProvider).isDemo) {
      return Scaffold(
        appBar: AppBar(title: const Text("RPS")),
        body: const AsyncPanel(
          title: "Katalog RPS belum tersedia",
          body: "API CampusOS belum menyediakan data RPS. Katalog contoh hanya tersedia dalam mode demo.",
          offline: true,
          onRetry: _noRetry,
        ),
      );
    }

    final results = RpsCatalogue.search(termId: _appliedTerm, query: _searchController.text);
    final pageCount = (results.length / 5).ceil();
    final page = pageCount == 0 ? 0 : _page.clamp(0, pageCount - 1);
    final visible = results.skip(page * 5).take(5).toList();
    final activeLabel = rpsDemoTerms.firstWhere((term) => term.id == _appliedTerm).label;

    return Scaffold(
      appBar: AppBar(title: const Text("RPS")),
      body: Column(
        children: [
          Expanded(
            child: ListView(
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
                      Icon(Icons.visibility_outlined, semanticLabel: "Data contoh"),
                      SizedBox(width: 8),
                      Expanded(child: Text("Katalog contoh · data fiktif")),
                    ],
                  ),
                ),
                const SizedBox(height: 16),
                DropdownButtonFormField<String>(
                  initialValue: _selectedTerm,
                  decoration: const InputDecoration(labelText: "Semester"),
                  items: [
                    for (final term in rpsDemoTerms)
                      DropdownMenuItem(value: term.id, child: Text(term.label)),
                  ],
                  onChanged: (value) => setState(() => _selectedTerm = value ?? _selectedTerm),
                ),
                const SizedBox(height: 8),
                SizedBox(
                  height: 48,
                  child: FilledButton.icon(
                    onPressed: () => setState(() {
                      _appliedTerm = _selectedTerm;
                      _page = 0;
                    }),
                    icon: const Icon(Icons.filter_list),
                    label: const Text("Tampilkan data"),
                  ),
                ),
                const SizedBox(height: 16),
                TextField(
                  controller: _searchController,
                  decoration: InputDecoration(
                    labelText: "Cari mata kuliah",
                    hintText: "Kode atau nama mata kuliah",
                    prefixIcon: const Icon(Icons.search),
                    suffixIcon: _searchController.text.isEmpty
                        ? null
                        : IconButton(
                            tooltip: "Hapus pencarian",
                            onPressed: () {
                              _searchController.clear();
                              setState(() => _page = 0);
                            },
                            icon: const Icon(Icons.close),
                          ),
                    border: const OutlineInputBorder(),
                  ),
                  onChanged: (_) => setState(() => _page = 0),
                ),
                const SizedBox(height: 12),
                Text(
                  "${results.length} mata kuliah · $activeLabel",
                  style: Theme.of(context).textTheme.bodyMedium,
                ),
                const SizedBox(height: 8),
                if (results.isEmpty)
                  const EmptyPanel(
                    title: "Mata kuliah tidak ditemukan",
                    body: "Coba kata kunci lain atau pilih semester yang berbeda.",
                    icon: Icons.search_off_outlined,
                  )
                else
                  for (final document in visible)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 8),
                      child: _RpsCard(document: document),
                    ),
              ],
            ),
          ),
          if (pageCount > 1)
            SafeArea(
              top: false,
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16),
                child: Row(
                  children: [
                    IconButton(
                      tooltip: "Halaman sebelumnya",
                      onPressed: page == 0 ? null : () => setState(() => _page--),
                      icon: const Icon(Icons.chevron_left),
                    ),
                    Expanded(
                      child: Text(
                        "Halaman ${page + 1} dari $pageCount",
                        textAlign: TextAlign.center,
                      ),
                    ),
                    IconButton(
                      tooltip: "Halaman berikutnya",
                      onPressed: page >= pageCount - 1 ? null : () => setState(() => _page++),
                      icon: const Icon(Icons.chevron_right),
                    ),
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }
}

void _noRetry() {}

class _RpsCard extends StatelessWidget {
  const _RpsCard({required this.document});

  final RpsDocument document;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).extension<CampusColors>()!;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              document.code,
              style: Theme.of(context).textTheme.labelLarge
                  ?.copyWith(color: Theme.of(context).colorScheme.primary),
            ),
            const SizedBox(height: 4),
            Text(
              document.title,
              style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 8),
            Text("${document.sks} SKS", style: TextStyle(color: colors.muted)),
            const SizedBox(height: 8),
            SizedBox(
              width: double.infinity,
              height: 48,
              child: document.sampleFileName == null
                  ? OutlinedButton.icon(
                      onPressed: null,
                      icon: const Icon(Icons.file_download_off_outlined),
                      label: const Text("Berkas belum tersedia"),
                    )
                  : OutlinedButton.icon(
                      onPressed: () => ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(
                          content: Text(
                            "${document.sampleFileName}: berkas contoh tidak benar-benar diunduh (demo).",
                          ),
                        ),
                      ),
                      icon: const Icon(Icons.download_outlined),
                      label: const Text("Unduh format RPS"),
                    ),
            ),
          ],
        ),
      ),
    );
  }
}
