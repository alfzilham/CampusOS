import "package:material_ui/material_ui.dart";

import "../data/mobile_changelog.dart";

class ChangelogScreen extends StatefulWidget {
  const ChangelogScreen({super.key});

  @override
  State<ChangelogScreen> createState() => _ChangelogScreenState();
}

class _ChangelogScreenState extends State<ChangelogScreen> {
  final _searchController = TextEditingController();
  String _query = "";
  ChangeCategory? _category;

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final query = _query.trim().toLowerCase();
    final changes = mobileChanges
        .where((change) => _category == null || change.category == _category)
        .where((change) => query.isEmpty || change.searchText.contains(query))
        .toList();

    return Scaffold(
      appBar: AppBar(title: const Text("Catatan perubahan")),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
        children: [
          Text("Perubahan CampusOS", style: Theme.of(context).textTheme.headlineSmall),
          const SizedBox(height: 8),
          Text(
            "Ringkasan fitur dan batasan prototipe aplikasi Android.",
            style: Theme.of(context).textTheme.bodyMedium,
          ),
          const SizedBox(height: 16),
          Card(
            child: ListTile(
              leading: const Icon(Icons.offline_pin_outlined),
              title: const Text("Tersimpan di perangkat"),
              subtitle: const Text("Tersedia offline · belum tersinkron dengan GitHub Releases"),
              isThreeLine: true,
            ),
          ),
          const SizedBox(height: 16),
          TextField(
            controller: _searchController,
            onChanged: (value) => setState(() => _query = value),
            textInputAction: TextInputAction.search,
            decoration: InputDecoration(
              labelText: "Cari perubahan",
              hintText: "Contoh: jadwal atau presensi",
              prefixIcon: const Icon(Icons.search_rounded),
              suffixIcon: _query.isEmpty
                  ? null
                  : IconButton(
                      tooltip: "Hapus pencarian",
                      onPressed: () {
                        _searchController.clear();
                        setState(() => _query = "");
                      },
                      icon: const Icon(Icons.close_rounded),
                    ),
            ),
          ),
          const SizedBox(height: 12),
          Text("Kategori", style: Theme.of(context).textTheme.labelLarge),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 4,
            children: [
              _categoryChip("Semua", null),
              for (final category in ChangeCategory.values) _categoryChip(category.label, category),
            ],
          ),
          const SizedBox(height: 16),
          if (changes.isEmpty)
            _EmptyChanges(onClear: _clearFilters)
          else
            for (final change in changes) ...[
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Chip(label: Text(change.category.label)),
                      const SizedBox(height: 8),
                      Text(change.title, style: Theme.of(context).textTheme.titleMedium),
                      const SizedBox(height: 8),
                      Text(change.description, style: Theme.of(context).textTheme.bodyMedium),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 8),
            ],
        ],
      ),
    );
  }

  Widget _categoryChip(String label, ChangeCategory? category) => FilterChip(
    label: Text(label),
    selected: _category == category,
    onSelected: (_) => setState(() => _category = category),
  );

  void _clearFilters() {
    _searchController.clear();
    setState(() {
      _query = "";
      _category = null;
    });
  }
}

class _EmptyChanges extends StatelessWidget {
  const _EmptyChanges({required this.onClear});

  final VoidCallback onClear;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 28),
    child: Column(
      children: [
        Icon(Icons.search_off_rounded, size: 36, color: Theme.of(context).colorScheme.primary),
        const SizedBox(height: 12),
        Text("Tidak ada perubahan yang cocok", style: Theme.of(context).textTheme.titleMedium),
        const SizedBox(height: 6),
        const Text("Coba kata lain atau pilih kategori Semua.", textAlign: TextAlign.center),
        const SizedBox(height: 12),
        FilledButton.tonal(onPressed: onClear, child: const Text("Hapus pencarian dan filter")),
      ],
    ),
  );
}
