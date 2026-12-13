import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:url_launcher/url_launcher.dart";

import "../../../core/config/app_config.dart";
import "../../../core/theme/campus_theme.dart";
import "../data/public_config.dart";
import "auth_controller.dart";

class LoginScreen extends ConsumerWidget {
  const LoginScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final auth = ref.watch(authControllerProvider);
    final controller = ref.read(authControllerProvider.notifier);
    final publicConfig = ref.watch(publicConfigProvider).value;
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
                            "Masuk dengan aman melalui browser. Pendaftaran dan pemulihan kata sandi dilakukan di situs web CampusOS.",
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
                          const SizedBox(height: 12),
                          OutlinedButton.icon(
                            onPressed: () => _openWeb("/lupa-kata-sandi"),
                            icon: const Icon(Icons.password_rounded),
                            label: const Text("Lupa kata sandi"),
                          ),
                          if (publicConfig != null && publicConfig.signupEnabled) ...[
                            const SizedBox(height: 8),
                            OutlinedButton.icon(
                              onPressed: () => _openWeb("/daftar"),
                              icon: const Icon(Icons.person_add_alt_1_rounded),
                              label: const Text("Daftar akun baru"),
                            ),
                            if (publicConfig.allowedEmailDomains.isNotEmpty) ...[
                              const SizedBox(height: 8),
                              Text(
                                "Pendaftaran memakai email kampus (${publicConfig.allowedEmailDomains.join(", ")}).",
                                textAlign: TextAlign.center,
                                style: Theme.of(context).textTheme.bodySmall?.copyWith(
                                  color: Theme.of(context).extension<CampusColors>()!.muted,
                                ),
                              ),
                            ],
                          ],
                        ],
                      ),
                    ),
                  ),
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

Future<void> _openWeb(String path) =>
    launchUrl(Uri.parse("${AppConfig.apiBaseUrl}$path"), mode: LaunchMode.externalApplication);
