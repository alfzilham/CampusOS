import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";

import "../../../core/theme/campus_theme.dart";
import "../../../core/widgets/async_panel.dart";
import "../../auth/presentation/auth_controller.dart";
import "../domain/course_contract.dart";

class ContractsScreen extends ConsumerStatefulWidget {
  const ContractsScreen({super.key});

  @override
  ConsumerState<ContractsScreen> createState() => _ContractsScreenState();
}

class _ContractsScreenState extends ConsumerState<ContractsScreen> {
  final _searchController = TextEditingController();
  String _selectedTerm = contractTerms.firstWhere((term) => term.active).id;
  String _appliedTerm = contractTerms.firstWhere((term) => term.active).id;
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
        appBar: AppBar(title: const Text("Kontrak kuliah")),
        body: const EmptyPanel(
          title: "Data kontrak kuliah belum tersedia",
          body: "API CampusOS belum menyediakan data kontrak kuliah. Katalog contoh hanya tersedia dalam mode demo.",
          icon: Icons.description_outlined,
        ),
      );
    }

    final results = ContractCatalogue.search(
      termId: _appliedTerm,
      query: _searchController.text,
    );
    final pageCount = (results.length / 5).ceil();
    final page = pageCount == 0 ? 0 : _page.clamp(0, pageCount - 1);
    final visible = results.skip(page * 5).take(5).toList();
    final termLabel = contractTerms.firstWhere((term) => term.id == _appliedTerm).label;

    return Scaffold(
      appBar: AppBar(title: const Text("Kontrak kuliah")),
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
                    for (final term in contractTerms)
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
                  "${results.length} mata kuliah · $termLabel",
                  style: Theme.of(context).textTheme.bodyMedium,
                ),
                const SizedBox(height: 8),
                if (results.isEmpty)
                  const EmptyPanel(
                    title: "Belum ada kontrak kuliah di semester ini",
                    body: "Data contoh tidak memuat mata kuliah yang sesuai dengan pilihan ini.",
                    icon: Icons.search_off_outlined,
                  )
                else
                  for (final course in visible)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 8),
                      child: _ContractCard(course: course),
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

class _ContractCard extends StatelessWidget {
  const _ContractCard({required this.course});

  final CourseContract course;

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
              course.code,
              style: Theme.of(context).textTheme.labelLarge?.copyWith(
                color: Theme.of(context).colorScheme.primary,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              course.title,
              style: Theme.of(context).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 8),
            Text("${course.sks} SKS", style: TextStyle(color: colors.muted)),
            const SizedBox(height: 8),
            SizedBox(
              width: double.infinity,
              height: 48,
              child: OutlinedButton.icon(
                onPressed: () => _showContractDetails(context, course),
                icon: const Icon(Icons.info_outline),
                label: const Text("Lihat rincian"),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

void _showContractDetails(BuildContext context, CourseContract course) {
  showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    showDragHandle: true,
    builder: (context) => SafeArea(
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(24, 8, 24, 24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              "${course.code} · ${course.title}",
              style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 4),
            Text("${course.sks} SKS"),
            const SizedBox(height: 20),
            const Text(
              "Rincian kontrak belum tersedia",
              style: TextStyle(fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 4),
            const Text(
              "Rincian kontrak kuliah tidak tersedia pada data referensi, jadi isinya tidak ditampilkan.",
            ),
            const SizedBox(height: 12),
            for (final field in contractDetailFields)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 8),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(
                      child: Text(field, style: const TextStyle(fontWeight: FontWeight.w600)),
                    ),
                    const SizedBox(width: 16),
                    const Text("Belum tersedia"),
                  ],
                ),
              ),
            const SizedBox(height: 8),
            SizedBox(
              width: double.infinity,
              height: 48,
              child: OutlinedButton(
                onPressed: () => Navigator.of(context).pop(),
                child: const Text("Tutup"),
              ),
            ),
          ],
        ),
      ),
    ),
  );
}
