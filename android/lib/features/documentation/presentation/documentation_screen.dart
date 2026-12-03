import "package:material_ui/material_ui.dart";

import "../data/mobile_guides.dart";

class DocumentationScreen extends StatefulWidget {
  const DocumentationScreen({super.key});

  @override
  State<DocumentationScreen> createState() => _DocumentationScreenState();
}

class _DocumentationScreenState extends State<DocumentationScreen> {
  final _searchController = TextEditingController();
  String _query = "";

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final query = _query.trim().toLowerCase();
    final guides = query.isEmpty
        ? mobileGuides
        : mobileGuides.where((guide) => guide.searchText.contains(query)).toList();

    return Scaffold(
      appBar: AppBar(title: const Text("Dokumentasi")),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
        children: [
          Text("Panduan memakai CampusOS", style: Theme.of(context).textTheme.headlineSmall),
          const SizedBox(height: 8),
          Text(
            "Informasi fitur dan batasannya. Panduan ini tersedia di perangkat dan dapat dibaca offline.",
            style: Theme.of(context).textTheme.bodyMedium,
          ),
          const SizedBox(height: 16),
          TextField(
            controller: _searchController,
            onChanged: (value) => setState(() => _query = value),
            textInputAction: TextInputAction.search,
            decoration: InputDecoration(
              labelText: "Cari panduan",
              hintText: "Contoh: jadwal, tugas, atau offline",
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
          const SizedBox(height: 16),
          if (guides.isEmpty)
            const _NoGuides()
          else
            for (final guide in guides) ...[
              Card(
                child: ExpansionTile(
                  leading: const Icon(Icons.menu_book_outlined),
                  title: Text(guide.title),
                  subtitle: Text("${guide.category} · ${guide.summary}"),
                  childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
                  children: [
                    for (final paragraph in guide.paragraphs)
                      Padding(
                        padding: const EdgeInsets.only(top: 12),
                        child: Align(
                          alignment: Alignment.centerLeft,
                          child: Text(paragraph, style: Theme.of(context).textTheme.bodyMedium),
                        ),
                      ),
                  ],
                ),
              ),
              const SizedBox(height: 8),
            ],
        ],
      ),
    );
  }
}

class _NoGuides extends StatelessWidget {
  const _NoGuides();

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 28),
    child: Column(
      children: [
        Icon(Icons.search_off_rounded, size: 36, color: Theme.of(context).colorScheme.primary),
        const SizedBox(height: 12),
        Text("Panduan tidak ditemukan", style: Theme.of(context).textTheme.titleMedium),
        const SizedBox(height: 6),
        Text("Coba kata lain atau hapus pencarian.", textAlign: TextAlign.center),
      ],
    ),
  );
}
