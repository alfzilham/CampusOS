import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:material_ui/material_ui.dart";
import "package:url_launcher/url_launcher.dart";

import "../data/update_service.dart";

/// Settings card that checks for a newer APK and opens the download in the
/// system browser. Installing stays a user action in Android.
class UpdateCard extends ConsumerWidget {
  const UpdateCard({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final check = ref.watch(updateCheckProvider);
    return Card(
      child: check.when(
        loading: () => const ListTile(
          leading: SizedBox(
            width: 24,
            height: 24,
            child: CircularProgressIndicator(strokeWidth: 2),
          ),
          title: Text("Memeriksa pembaruan..."),
        ),
        error: (_, _) => _retry(ref, "Pembaruan tidak dapat diperiksa saat ini."),
        data: (result) => switch (result.status) {
          UpdateStatus.upToDate => ListTile(
            leading: const Icon(Icons.check_circle_outline),
            title: const Text("Aplikasi sudah terbaru"),
            subtitle: Text("Versi ${result.release?.version ?? ""}"),
            trailing: TextButton(
              onPressed: () => ref.invalidate(updateCheckProvider),
              child: const Text("Periksa lagi"),
            ),
          ),
          UpdateStatus.unavailable => _retry(ref, "Informasi pembaruan belum tersedia."),
          UpdateStatus.available || UpdateStatus.required => _available(context, result),
        },
      ),
    );
  }

  Widget _retry(WidgetRef ref, String message) => ListTile(
    leading: const Icon(Icons.cloud_off_outlined),
    title: Text(message),
    trailing: TextButton(
      onPressed: () => ref.invalidate(updateCheckProvider),
      child: const Text("Coba lagi"),
    ),
  );

  Widget _available(BuildContext context, UpdateResult result) {
    final release = result.release!;
    final required = result.status == UpdateStatus.required;
    return Padding(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            required
                ? "Pembaruan wajib: versi ${release.version}"
                : "Versi ${release.version} tersedia",
            style: Theme.of(context).textTheme.titleMedium,
          ),
          if (required)
            const Text("Versi aplikasi Anda tidak lagi didukung. Perbarui untuk melanjutkan."),
          for (final note in release.notes) Text("• $note"),
          if (release.sha256 != null)
            Text("SHA-256: ${release.sha256}", style: Theme.of(context).textTheme.bodySmall),
          const SizedBox(height: 12),
          FilledButton.icon(
            onPressed: () => launchUrl(release.url!, mode: LaunchMode.externalApplication),
            icon: const Icon(Icons.download),
            label: const Text("Unduh pembaruan"),
          ),
        ],
      ),
    );
  }
}
