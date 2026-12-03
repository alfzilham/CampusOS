import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:intl/intl.dart";

import "../../../core/theme/campus_theme.dart";
import "../../../core/widgets/async_panel.dart";
import "../../auth/presentation/auth_controller.dart";
import "../data/demo_media_provider.dart";
import "../domain/media_file.dart";

class MediaScreen extends ConsumerStatefulWidget {
  const MediaScreen({super.key});

  @override
  ConsumerState<MediaScreen> createState() => _MediaScreenState();
}

class _MediaScreenState extends ConsumerState<MediaScreen> {
  final _searchController = TextEditingController();
  MediaFileKind? _kind;

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (!ref.watch(authControllerProvider).isDemo) {
      return Scaffold(
        appBar: AppBar(title: const Text("Media")),
        body: const EmptyPanel(
          title: "Media belum tersedia",
          body: "API media belum tersedia. Contoh berkas hanya tampil dalam mode demo; unggahan dan unduhan belum tersedia.",
          icon: Icons.folder_open_outlined,
        ),
      );
    }

    final files = ref.watch(demoMediaFilesProvider);
    final query = _searchController.text.trim().toLowerCase();
    final visibleFiles =
        files
            .where(
              (file) =>
                  (_kind == null || file.kind == _kind) && file.name.toLowerCase().contains(query),
            )
            .toList()
          ..sort((first, second) => second.uploadedAt.compareTo(first.uploadedAt));

    return Scaffold(
      appBar: AppBar(title: const Text("Media")),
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
                Icon(Icons.visibility_outlined, semanticLabel: "Berkas contoh"),
                SizedBox(width: 8),
                Expanded(child: Text("Berkas contoh · tidak tersimpan di server")),
              ],
            ),
          ),
          const SizedBox(height: 16),
          TextField(
            controller: _searchController,
            decoration: InputDecoration(
              labelText: "Cari berkas",
              hintText: "Cari nama berkas",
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
          const SizedBox(height: 12),
          DropdownButtonFormField<MediaFileKind?>(
            initialValue: _kind,
            decoration: const InputDecoration(labelText: "Jenis berkas"),
            items: [
              const DropdownMenuItem<MediaFileKind?>(value: null, child: Text("Semua jenis")),
              for (final kind in MediaFileKind.values)
                DropdownMenuItem<MediaFileKind?>(value: kind, child: Text(kind.label)),
            ],
            onChanged: (kind) => setState(() => _kind = kind),
          ),
          const SizedBox(height: 16),
          if (files.isEmpty)
            const EmptyPanel(
              title: "Belum ada media",
              body: "Berkas yang diunggah saat mengumpulkan tugas akan tampil di sini.",
              icon: Icons.folder_open_outlined,
            )
          else if (visibleFiles.isEmpty)
            EmptyPanel(
              title: "Tidak ada berkas yang cocok",
              body: "Ubah kata kunci atau pilih jenis berkas lain.",
              icon: Icons.search_off_outlined,
            )
          else
            for (final file in visibleFiles) ...[
              _MediaCard(file: file, onOpen: () => _showPreview(file)),
              const SizedBox(height: 8),
            ],
        ],
      ),
    );
  }

  Future<void> _showPreview(MediaFile file) => showDialog<void>(
    context: context,
    builder: (dialogContext) => AlertDialog(
      title: const Text("Pratinjau berkas contoh"),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(file.name, style: Theme.of(dialogContext).textTheme.titleMedium),
          const SizedBox(height: 8),
          Text("${file.kind.label} · ${file.size}"),
          if (file.courseName case final courseName?) ...[
            const SizedBox(height: 4),
            Text(courseName),
          ],
          const SizedBox(height: 16),
          const Icon(Icons.insert_drive_file_outlined, size: 44),
          const SizedBox(height: 8),
          const Text("Isi berkas tidak tersedia di prototipe."),
          const SizedBox(height: 8),
          const Text("Berkas contoh tidak bisa diunduh dan tidak disimpan di server."),
        ],
      ),
      actions: [
        TextButton(
          style: TextButton.styleFrom(
            foregroundColor: Theme.of(dialogContext).colorScheme.onSurface,
          ),
          onPressed: () => Navigator.of(dialogContext).pop(),
          child: const Text("Tutup"),
        ),
      ],
    ),
  );
}

class _MediaCard extends StatelessWidget {
  const _MediaCard({required this.file, required this.onOpen});

  final MediaFile file;
  final VoidCallback onOpen;

  @override
  Widget build(BuildContext context) {
    final muted = Theme.of(context).extension<CampusColors>()!.muted;
    return Card(
      child: ListTile(
        minVerticalPadding: 12,
        leading: CircleAvatar(
          backgroundColor: Theme.of(context).colorScheme.secondaryContainer,
          child: Icon(_iconFor(file.kind), semanticLabel: file.kind.label),
        ),
        title: Text(file.name, maxLines: 2, overflow: TextOverflow.ellipsis),
        subtitle: Padding(
          padding: const EdgeInsets.only(top: 4),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text("${file.kind.label} · ${file.size}"),
              if (file.courseName != null) Text(file.courseName!),
              Text(
                "Diunggah ${DateFormat("d MMM y, HH:mm", "id_ID").format(file.uploadedAt)} WIB",
                style: TextStyle(color: muted),
              ),
            ],
          ),
        ),
        trailing: const Icon(Icons.chevron_right),
        isThreeLine: true,
        onTap: onOpen,
      ),
    );
  }
}

IconData _iconFor(MediaFileKind kind) => switch (kind) {
  MediaFileKind.pdf => Icons.picture_as_pdf_outlined,
  MediaFileKind.document => Icons.description_outlined,
  MediaFileKind.image => Icons.image_outlined,
  MediaFileKind.presentation => Icons.slideshow_outlined,
};
