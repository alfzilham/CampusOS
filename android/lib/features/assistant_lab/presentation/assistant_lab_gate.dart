import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";

import "../../../core/widgets/async_panel.dart";
import "../data/assistant_role_provider.dart";

class AssistantLabGate extends ConsumerWidget {
  const AssistantLabGate({super.key, required this.title, required this.child});

  final String title;
  final Widget child;

  @override
  Widget build(BuildContext context, WidgetRef ref) => ref
      .watch(assistantRoleProvider)
      .when(
        loading: () => Scaffold(
          appBar: AppBar(title: Text(title)),
          body: const Center(
            child: CircularProgressIndicator(semanticsLabel: "Memeriksa peran akun"),
          ),
        ),
        error: (error, stackTrace) => Scaffold(
          appBar: AppBar(title: Text(title)),
          body: AsyncPanel(
            title: "Peran belum dapat diverifikasi",
            body: "Periksa koneksi lalu coba lagi. Layar Asisten lab hanya dibuka untuk akun dengan peran yang sesuai.",
            offline: true,
            onRetry: () => ref.invalidate(assistantRoleProvider),
          ),
        ),
        data: (allowed) => allowed
            ? child
            : Scaffold(
                appBar: AppBar(title: Text(title)),
                body: const Center(
                  child: Padding(
                    padding: EdgeInsets.all(24),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(Icons.lock_outline_rounded, size: 40),
                        SizedBox(height: 12),
                        Text("Akses tidak tersedia", style: TextStyle(fontSize: 20)),
                        SizedBox(height: 8),
                        Text(
                          "Menu ini hanya tersedia untuk akun Asisten lab.",
                          textAlign: TextAlign.center,
                        ),
                      ],
                    ),
                  ),
                ),
              ),
      );
}
