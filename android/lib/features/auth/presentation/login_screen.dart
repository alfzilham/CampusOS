import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";

import "../../../core/config/app_config.dart";
import "../../../core/theme/campus_theme.dart";
import "auth_controller.dart";

class LoginScreen extends ConsumerWidget {
  const LoginScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final auth = ref.watch(authControllerProvider);
    final controller = ref.read(authControllerProvider.notifier);
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 440),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Center(
                    child: Image.asset(
                      "assets/branding/logo-mark.webp",
                      width: 92,
                      height: 92,
                      semanticLabel: "Logo CampusOS",
                    ),
                  ),
                  const SizedBox(height: 24),
                  Text(
                    "Ruang akademikmu, lebih teratur.",
                    textAlign: TextAlign.center,
                    style: Theme.of(context).textTheme.headlineSmall
                        ?.copyWith(fontWeight: FontWeight.w700),
                  ),
                  const SizedBox(height: 10),
                  Text(
                    "Masuk untuk melihat jadwal, kelas, dan tugas dalam satu tempat.",
                    textAlign: TextAlign.center,
                    style: TextStyle(color: Theme.of(context).extension<CampusColors>()!.muted),
                  ),
                  const SizedBox(height: 32),
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(20),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Text("Akun CampusOS", style: Theme.of(context).textTheme.titleMedium),
                          const SizedBox(height: 8),
                          Text(
                            "Kamu akan masuk dengan aman melalui browser. Akun perlu disiapkan oleh pengelola.",
                            style: TextStyle(
                              color: Theme.of(context).extension<CampusColors>()!.muted,
                            ),
                          ),
                          if (auth.error != null) ...[
                            const SizedBox(height: 16),
                            Semantics(
                              liveRegion: true,
                              child: Text(
                                auth.error!,
                                style: TextStyle(color: Theme.of(context).colorScheme.error),
                              ),
                            ),
                          ],
                          const SizedBox(height: 20),
                          FilledButton.icon(
                            onPressed: auth.isLoading ? null : controller.signIn,
                            icon: auth.isLoading
                                ? const SizedBox.square(
                                    dimension: 18,
                                    child: CircularProgressIndicator(
                                      strokeWidth: 2,
                                      color: Colors.white,
                                    ),
                                  )
                                : const Icon(Icons.lock_open_rounded),
                            label: Text(
                              auth.isLoading ? "Menghubungkan…" : "Masuk dengan CampusOS",
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                  if (AppConfig.demoMode) ...[
                    const SizedBox(height: 16),
                    OutlinedButton.icon(
                      onPressed: controller.enterDemo,
                      icon: const Icon(Icons.visibility_outlined),
                      label: const Text("Jelajahi demo fiktif"),
                    ),
                    const SizedBox(height: 8),
                    OutlinedButton.icon(
                      onPressed: () => controller.enterDemo(assistant: true),
                      icon: const Icon(Icons.science_outlined),
                      label: const Text("Jelajahi demo Asisten lab"),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      "Mode demo hanya memakai data contoh dan tidak mengirim tindakan akademik.",
                      textAlign: TextAlign.center,
                      style: Theme.of(context).textTheme.bodySmall
                          ?.copyWith(color: Theme.of(context).extension<CampusColors>()!.muted),
                    ),
                  ],
                  const SizedBox(height: 24),
                  Text(
                    "CampusOS · ruang belajar terorganisasi",
                    textAlign: TextAlign.center,
                    style: Theme.of(context).textTheme.labelMedium
                        ?.copyWith(color: Theme.of(context).colorScheme.primary),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
