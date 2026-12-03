import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";

import "../../../core/providers.dart";
import "../../../core/theme/campus_theme.dart";
import "../../../core/widgets/async_panel.dart";

class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final profile = ref.watch(homeDataProvider);
    return Scaffold(
      appBar: AppBar(title: const Text("Profil")),
      body: profile.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, _) => AsyncPanel(
          title: "Profil belum dapat dimuat",
          body: _errorMessage(error),
          offline: true,
          onRetry: () => ref.invalidate(homeDataProvider),
        ),
        data: (data) => ListView(
          padding: const EdgeInsets.all(20),
          children: [
            CircleAvatar(
              radius: 36,
              backgroundColor: const Color(0xFFE3F1E6),
              foregroundColor: CampusTheme.primary,
              child: Text(
                data.profile.name.characters.first.toUpperCase(),
                style: Theme.of(context).textTheme.headlineMedium,
              ),
            ),
            const SizedBox(height: 16),
            Center(child: Text(data.profile.name, style: Theme.of(context).textTheme.titleLarge)),
            const SizedBox(height: 24),
            Card(
              child: Column(
                children: [
                  ListTile(title: const Text("Email"), subtitle: Text(data.profile.email)),
                  const Divider(height: 1),
                  ListTile(
                    title: const Text("Username / NIM"),
                    subtitle: Text(data.profile.username ?? "Belum tersedia"),
                  ),
                  const Divider(height: 1),
                  ListTile(
                    title: const Text("Peran"),
                    subtitle: Text(data.profile.role == "assistant" ? "Asisten lab" : "Mahasiswa"),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

String _errorMessage(Object error) {
  final message = error.toString();
  if (message.contains("SocketException") || message.contains("connection error")) {
    return "Periksa koneksi internet atau pastikan server sedang berjalan.";
  }
  return message;
}
