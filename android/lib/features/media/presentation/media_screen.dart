import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:url_launcher/url_launcher.dart";

import "../../../core/errors/error_messages.dart";
import "../../../core/theme/campus_theme.dart";
import "../../../core/widgets/async_panel.dart";
import "../../academic/presentation/academic_async.dart";
import "../../auth/presentation/auth_controller.dart";
import "../data/file_pick.dart";
import "../data/media_repository.dart";
import "../domain/media_models.dart";

class MediaScreen extends ConsumerStatefulWidget {
  const MediaScreen({super.key});

  @override
  ConsumerState<MediaScreen> createState() => _MediaScreenState();
}

class _MediaScreenState extends ConsumerState<MediaScreen> {
  bool _uploading = false;

  Future<void> _upload() async {
    if (_uploading) return;
    setState(() => _uploading = true);
    final messenger = ScaffoldMessenger.of(context);
    try {
      final picked = await ref.read(filePickerProvider).pick();
      if (picked == null) return;
      final file = await ref.read(mediaRepositoryProvider).upload(picked);
      ref.invalidate(mediaListProvider);
      messenger.showSnackBar(SnackBar(content: Text("${file.name} berhasil diunggah.")));
    } catch (error) {
      messenger.showSnackBar(
        SnackBar(content: Text("Berkas belum dapat diunggah: ${friendlyErrorMessage(error)}")),
      );
    } finally {
      if (mounted) setState(() => _uploading = false);
    }
  }

  Future<void> _open(MediaFile file) async {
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
        SnackBar(content: Text("Berkas belum dapat dibuka: ${friendlyErrorMessage(error)}")),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final value = ref.watch(mediaListProvider);
    final canWrite = canWriteAcademic(ref.watch(authControllerProvider));
    final muted = Theme.of(context).extension<CampusColors>()!.muted;
    return Scaffold(
      appBar: AppBar(title: const Text("Media")),
      body: academicAsync(
        value: value,
        onRetry: () => ref.invalidate(mediaListProvider),
        errorTitle: "Media belum dapat dimuat",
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
                      "Maksimum 4 MiB: PDF, PNG, JPEG, WebP, atau teks.",
                      style: TextStyle(color: muted),
                    ),
                    const SizedBox(height: 12),
                    SizedBox(
                      width: double.infinity,
                      child: FilledButton.icon(
                        onPressed: canWrite && !_uploading ? _upload : null,
                        icon: _uploading
                            ? const SizedBox.square(
                                dimension: 18,
                                child: CircularProgressIndicator(strokeWidth: 2),
                              )
                            : const Icon(Icons.upload_file_outlined),
                        label: Text(
                          _uploading
                              ? "Mengunggah…"
                              : canWrite
                              ? "Pilih berkas"
                              : "Unggah belum aktif",
                        ),
                      ),
                    ),
                    if (!canWrite) ...[
                      const SizedBox(height: 6),
                      Text(
                        "Masuk lagi untuk memperbarui izin tindakan akademik (academic:write).",
                        style: TextStyle(color: muted),
                      ),
                    ],
                  ],
                ),
              ),
            ),
            const SizedBox(height: 16),
            if (files.isEmpty)
              const EmptyPanel(
                title: "Belum ada berkas",
                body: "Berkas yang Anda unggah melalui CampusOS akan muncul di sini.",
                icon: Icons.folder_open_outlined,
              )
            else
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
                    onTap: () => _open(file),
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
