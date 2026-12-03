import "package:material_ui/material_ui.dart";

import "../../../core/widgets/async_panel.dart";

class SocialScreen extends StatelessWidget {
  const SocialScreen({super.key});

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text("Sosial")),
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
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Icon(Icons.verified_user_outlined, semanticLabel: "Akun resmi terverifikasi"),
              SizedBox(width: 8),
              Expanded(
                child: Text(
                  "Akun hanya ditampilkan setelah diverifikasi sebagai milik CampusOS.",
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        Card(
          child: const EmptyPanel(
            title: "Belum ada tautan sosial resmi",
            body: "Belum ada akun sosial CampusOS yang terverifikasi. Halaman ini sengaja kosong agar tidak menampilkan tautan palsu.",
            icon: Icons.share_outlined,
          ),
        ),
      ],
    ),
  );
}
