import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";

import "../../update/presentation/update_card.dart";
import "../data/appearance_controller.dart";

class SettingsScreen extends ConsumerWidget {
  const SettingsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final mode = ref.watch(appearanceControllerProvider);
    final controller = ref.read(appearanceControllerProvider.notifier);
    return Scaffold(
      appBar: AppBar(title: const Text("Pengaturan")),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text("Tampilan", style: Theme.of(context).textTheme.titleLarge),
          const SizedBox(height: 6),
          Text(
            "Pilih tema yang nyaman digunakan di CampusOS.",
            style: TextStyle(color: Theme.of(context).colorScheme.onSurfaceVariant),
          ),
          const SizedBox(height: 16),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Padding(
                    padding: EdgeInsets.fromLTRB(8, 8, 8, 14),
                    child: Text("Tema aplikasi"),
                  ),
                  SegmentedButton<ThemeMode>(
                    segments: const [
                      ButtonSegment(
                        value: ThemeMode.system,
                        label: Text("Sistem"),
                        icon: Icon(Icons.phone_android),
                      ),
                      ButtonSegment(
                        value: ThemeMode.light,
                        label: Text("Terang"),
                        icon: Icon(Icons.light_mode_outlined),
                      ),
                      ButtonSegment(
                        value: ThemeMode.dark,
                        label: Text("Gelap"),
                        icon: Icon(Icons.dark_mode_outlined),
                      ),
                    ],
                    selected: {mode},
                    onSelectionChanged: (selection) => controller.setMode(selection.first),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 24),
          Text("PEMBARUAN", style: Theme.of(context).textTheme.labelMedium),
          const SizedBox(height: 8),
          const UpdateCard(),
          const SizedBox(height: 24),
          Text("TENTANG", style: Theme.of(context).textTheme.labelMedium),
          const SizedBox(height: 8),
          const Card(
            child: Column(
              children: [
                ListTile(
                  leading: Icon(Icons.info_outline_rounded),
                  title: Text("CampusOS untuk Android"),
                  subtitle: Text("Ruang akademik dalam satu tempat"),
                ),
                Divider(height: 1, indent: 56),
                ListTile(
                  leading: Icon(Icons.verified_user_outlined),
                  title: Text("Privasi"),
                  subtitle: Text("Data profil hanya ditampilkan untuk akun yang masuk."),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
