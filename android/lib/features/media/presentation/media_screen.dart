import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:url_launcher/url_launcher.dart";

import "../../../core/theme/campus_theme.dart";
import "../../../core/widgets/async_panel.dart";
import "../../academic/presentation/academic_async.dart";
import "../data/media_repository.dart";
import "../domain/media_models.dart";

class MediaScreen extends ConsumerWidget {
  const MediaScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final value = ref.watch(mediaListProvider);
    final muted = Theme.of(context).extension<CampusColors>()!.muted;
    return Scaffold(
      appBar: AppBar(title: const Text("Media")),
      body: academicAsync(
        value: value,
        onRetry: () => ref.invalidate(mediaListProvider),
        errorTitle: "Media belum dapat dimuat",
        isEmpty: (files) => files.isEmpty,
        empty: const EmptyPanel(
          title: "Belum ada berkas",
          body: "Berkas yang Anda unggah melalui CampusOS akan muncul di sini.",
          icon: Icons.folder_open_outlined,
        ),
        builder: (files) => ListView(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
          children: [
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text("Unggah berkas", style: Theme.of(context).textTheme.titleMedium),
                    const SizedBox(height: 6),
                    Text(
                      "Maksimum 4 MiB: PDF, PNG, JPEG, WebP, atau teks. Unggahan memerlukan izin academic:write.",
                      style: TextStyle(color: muted),
                    ),
                    const SizedBox(height: 12),
                    SizedBox(
                      width: double.infinity,
                      child: FilledButton.icon(
                        onPressed: null,
                        icon: const Icon(Icons.upload_file_outlined),
                        label: const Text("Unggah belum aktif"),
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 16),
            for (final file in files) ...[
              Card(
                child: ListTile(
                  minVerticalPadding: 12,
                  leading: Icon(_iconFor(file.contentType)),
                  title: Text(file.name, maxLines: 1, overflow: TextOverflow.ellipsis),
                  subtitle: Text(
                    "${_formatSize(file.size)} · ${formatDateTime(file.createdAt)}",
                    style: TextStyle(color: muted),
                  ),
                  trailing: const Icon(Icons.download_outlined),
                  onTap: () => _open(context, ref, file),
                ),
              ),
              const SizedBox(height: 8),
            ],
          ],
        ),
      ),
    );
  }

  Future<void> _open(BuildContext context, WidgetRef ref, MediaFile file) async {
    final messenger = ScaffoldMessenger.of(context);
    try {
      final download = await ref.read(mediaRepositoryProvider).downloadUrl(file.id);
      final opened = await launchUrl(
        Uri.parse(download.url),
        mode: LaunchMode.externalApplication,
      );
      if (!opened) throw Exception("Tautan tidak dapat dibuka.");
    } catch (error) {
      messenger.showSnackBar(
        SnackBar(content: Text("Berkas belum dapat dibuka: $error")),
      );
    }
  }
}

IconData _iconFor(String contentType) => switch (contentType) {
  "application/pdf" => Icons.picture_as_pdf_outlined,
  "image/png" || "image/jpeg" || "image/webp" => Icons.image_outlined,
  "text/plain" => Icons.text_snippet_outlined,
  _ => Icons.insert_drive_file_outlined,
};

String _formatSize(int bytes) {
  if (bytes < 1024) return "$bytes B";
  if (bytes < 1024 * 1024) return "${(bytes / 1024).toStringAsFixed(1)} KB";
  return "${(bytes / (1024 * 1024)).toStringAsFixed(1)} MB";
}
