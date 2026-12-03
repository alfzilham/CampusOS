import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:material_ui/material_ui.dart";

import "../../auth/presentation/auth_controller.dart";
import "../../settings/data/appearance_controller.dart";

class AccountScreen extends ConsumerWidget {
  const AccountScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) => Scaffold(
    appBar: AppBar(title: const Text("Kelola akun")),
    body: ListView(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
      children: [
        Text("Akun dan privasi", style: Theme.of(context).textTheme.headlineSmall),
        const SizedBox(height: 8),
        Text(
          "Kelola sesi CampusOS dan pahami data yang tersimpan di perangkat.",
          style: Theme.of(context).textTheme.bodyMedium,
        ),
        const SizedBox(height: 20),
        Text("Koneksi sumber data", style: Theme.of(context).textTheme.titleLarge),
        const SizedBox(height: 6),
        const Text(
          "Belum ada integrasi dengan sistem kampus. CampusOS tidak meminta kata sandi layanan lain.",
        ),
        const SizedBox(height: 12),
        const Card(
          child: Column(
            children: [
              _SourceTile(
                icon: Icons.school_outlined,
                title: "SIM Kuliah",
                subtitle: "Belum terhubung · keputusan integrasi belum dibuat",
              ),
              Divider(height: 1, indent: 56),
              _SourceTile(
                icon: Icons.menu_book_outlined,
                title: "EdLink",
                subtitle: "Belum terhubung · keputusan integrasi belum dibuat",
              ),
              Divider(height: 1, indent: 56),
              _SourceTile(
                icon: Icons.cast_for_education_outlined,
                title: "Google Classroom",
                subtitle: "Belum terhubung · keputusan integrasi belum dibuat",
              ),
            ],
          ),
        ),
        const SizedBox(height: 24),
        Text("Privasi", style: Theme.of(context).textTheme.titleLarge),
        const SizedBox(height: 8),
        const Card(
          child: Column(
            children: [
              ListTile(
                leading: Icon(Icons.key_outlined),
                title: Text("Sesi CampusOS"),
                subtitle: Text(
                  "Token sesi disimpan di penyimpanan aman Android. Sesi demo bersifat lokal dan tidak memakai kata sandi.",
                ),
                isThreeLine: true,
              ),
              Divider(height: 1, indent: 56),
              ListTile(
                leading: Icon(Icons.palette_outlined),
                title: Text("Preferensi tampilan"),
                subtitle: Text(
                  "Pilihan tema terang, gelap, atau mengikuti sistem disimpan di perangkat ini.",
                ),
                isThreeLine: true,
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        OutlinedButton.icon(
          onPressed: () => _confirmResetAppearance(context, ref),
          icon: const Icon(Icons.restart_alt_rounded),
          label: const Text("Reset preferensi tampilan"),
        ),
        const SizedBox(height: 24),
        Text("Sesi", style: Theme.of(context).textTheme.titleLarge),
        const SizedBox(height: 8),
        FilledButton.tonalIcon(
          onPressed: () => ref.read(authControllerProvider.notifier).signOut(),
          icon: const Icon(Icons.logout_rounded),
          label: const Text("Keluar dari CampusOS"),
        ),
      ],
    ),
  );

  Future<void> _confirmResetAppearance(BuildContext context, WidgetRef ref) async {
    final reset = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text("Reset preferensi tampilan?"),
        content: const Text(
          "Tema akan mengikuti pengaturan sistem. Sesi akun dan data lainnya tidak akan dihapus.",
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text("Batal")),
          FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text("Reset")),
        ],
      ),
    );
    if (reset == true) {
      await ref.read(appearanceControllerProvider.notifier).setMode(ThemeMode.system);
    }
  }
}

class _SourceTile extends StatelessWidget {
  const _SourceTile({required this.icon, required this.title, required this.subtitle});

  final IconData icon;
  final String title;
  final String subtitle;

  @override
  Widget build(BuildContext context) => ListTile(
    leading: Icon(icon),
    title: Text(title),
    subtitle: Text(subtitle),
  );
}
