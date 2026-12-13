import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";

import "../../../core/errors/error_messages.dart";
import "../../../core/theme/campus_theme.dart";
import "../../academic/data/academic_records_repository.dart";
import "../../auth/presentation/auth_controller.dart";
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

  Future<void> _join() async {
    final code = await showDialog<String>(
      context: context,
      builder: (_) => const _JoinDialog(),
    );
    if (code == null || code.isEmpty || !mounted) return;
    final messenger = ScaffoldMessenger.of(context);
    try {
      final enrollment = await ref.read(exploreRepositoryProvider).join(code);
      ref.invalidate(exploreOfferingsProvider);
      ref.invalidate(krsProvider);
      messenger.showSnackBar(
        SnackBar(content: Text("Berhasil bergabung ke ${enrollment.offering.title}.")),
      );
    } catch (error) {
      messenger.showSnackBar(
        SnackBar(content: Text("Belum dapat bergabung: ${friendlyErrorMessage(error)}")),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final value = ref.watch(exploreOfferingsProvider(_query));
    final canWrite = canWriteAcademic(ref.watch(authControllerProvider));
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
                                      onPressed: canWrite ? _join : null,
                                      icon: const Icon(Icons.login_rounded),
                                      label: Text(
                                        canWrite ? "Gabung dengan kode" : "Gabung belum aktif",
                                      ),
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

class _JoinDialog extends StatefulWidget {
  const _JoinDialog();

  @override
  State<_JoinDialog> createState() => _JoinDialogState();
}

class _JoinDialogState extends State<_JoinDialog> {
  final _controller = TextEditingController();

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AlertDialog(
    title: const Text("Gabung kelas"),
    content: TextField(
      controller: _controller,
      autofocus: true,
      textCapitalization: TextCapitalization.characters,
      decoration: const InputDecoration(
        labelText: "Kode kelas",
        hintText: "Minta kode dari dosen",
      ),
    ),
    actions: [
      TextButton(
        onPressed: () => Navigator.pop(context),
        child: const Text("Batal"),
      ),
      FilledButton(
        onPressed: () => Navigator.pop(context, _controller.text.trim()),
        child: const Text("Gabung"),
      ),
    ],
  );
}
