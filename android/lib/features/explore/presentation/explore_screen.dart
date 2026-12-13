import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";

import "../../../core/theme/campus_theme.dart";
import "../data/explore_repository.dart";

class ExploreScreen extends ConsumerStatefulWidget {
  const ExploreScreen({super.key});

  @override
  ConsumerState<ExploreScreen> createState() => _ExploreScreenState();
}

class _ExploreScreenState extends ConsumerState<ExploreScreen> {
  final _searchController = TextEditingController();
  String _query = "";

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final value = ref.watch(exploreOfferingsProvider(_query));
    final muted = Theme.of(context).extension<CampusColors>()!.muted;
    return Scaffold(
      appBar: AppBar(title: const Text("Jelajah")),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
            child: TextField(
              controller: _searchController,
              onChanged: (text) => setState(() => _query = text.trim()),
              decoration: InputDecoration(
                labelText: "Cari kelas",
                hintText: "Kode atau judul",
                prefixIcon: const Icon(Icons.search),
                suffixIcon: _query.isEmpty
                    ? null
                    : IconButton(
                        tooltip: "Hapus pencarian",
                        onPressed: () {
                          _searchController.clear();
                          setState(() => _query = "");
                        },
                        icon: const Icon(Icons.close),
                      ),
                border: const OutlineInputBorder(),
              ),
            ),
          ),
          Expanded(
            child: value.when(
              loading: () => const Center(
                child: CircularProgressIndicator(semanticsLabel: "Memuat katalog kelas"),
              ),
              error: (error, _) => Center(
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: Text(
                    "Katalog kelas belum dapat dimuat: $error",
                    textAlign: TextAlign.center,
                  ),
                ),
              ),
              data: (offerings) => offerings.isEmpty
                  ? const Padding(
                      padding: EdgeInsets.symmetric(horizontal: 24, vertical: 36),
                      child: Column(
                        children: [
                          Icon(Icons.explore_outlined, size: 36),
                          SizedBox(height: 12),
                          Text("Kelas tidak ditemukan", textAlign: TextAlign.center),
                          SizedBox(height: 6),
                          Text(
                            "Coba kode atau judul mata kuliah lain.",
                            textAlign: TextAlign.center,
                          ),
                        ],
                      ),
                    )
                  : ListView(
                      padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
                      children: [
                        Text(
                          "Bergabung ke kelas memerlukan kode dari dosen dan izin academic:write.",
                          style: TextStyle(color: muted),
                        ),
                        const SizedBox(height: 12),
                        for (final offering in offerings) ...[
                          Card(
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
                                  Text(
                                    offering.title,
                                    style: Theme.of(context).textTheme.titleMedium,
                                  ),
                                  const SizedBox(height: 6),
                                  Text(
                                    [
                                      ?offering.lecturerName,
                                      if (offering.room case final room?) "Ruang $room",
                                      "${offering.enrolledCount} peserta",
                                    ].join(" · "),
                                  ),
                                  const SizedBox(height: 12),
                                  SizedBox(
                                    width: double.infinity,
                                    child: OutlinedButton.icon(
                                      onPressed: null,
                                      icon: const Icon(Icons.login_rounded),
                                      label: const Text("Gabung belum aktif"),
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
          ),
        ],
      ),
    );
  }
}
