import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:go_router/go_router.dart";

import "../../../core/errors/app_error.dart";
import "../../../core/theme/campus_theme.dart";
import "../../../core/widgets/async_panel.dart";
import "../../auth/presentation/auth_controller.dart";
import "../data/academic_providers.dart";
import "../domain/academic_module.dart";

class AcademicScreen extends ConsumerWidget {
  const AcademicScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final isDemo = ref.watch(authControllerProvider).isDemo;
    final modules = ref.watch(academicModulesProvider);
    return Scaffold(
      appBar: AppBar(title: const Text("MyAcademic")),
      body: modules.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, _) => AsyncPanel(
          title: "Daftar modul belum dapat dimuat",
          body: _errorMessage(error),
          offline: _isOffline(error),
          onRetry: () => ref.invalidate(academicModulesProvider),
        ),
        data: (items) => ListView(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
          children: [
            _ModuleNotice(isDemo: isDemo),
            const SizedBox(height: 16),
            if (items.isEmpty)
              const EmptyPanel(
                title: "Belum ada modul akademik",
                body: "Belum ada pintasan modul yang tersedia untuk akun ini.",
                icon: Icons.school_outlined,
              )
            else
              for (final module in items) ...[
                _ModuleCard(module: module),
                const SizedBox(height: 8),
              ],
          ],
        ),
      ),
    );
  }
}

class AcademicModuleScreen extends ConsumerWidget {
  const AcademicModuleScreen({super.key, required this.slug});

  final String slug;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final isDemo = ref.watch(authControllerProvider).isDemo;
    final module = ref.watch(academicModuleProvider(slug));
    return Scaffold(
      appBar: AppBar(title: const Text("MyAcademic")),
      body: module.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, _) => AsyncPanel(
          title: "Modul belum dapat dimuat",
          body: _errorMessage(error),
          offline: _isOffline(error),
          onRetry: () => ref.invalidate(academicModuleProvider(slug)),
        ),
        data: (item) => item == null
            ? ListView(
                padding: const EdgeInsets.all(16),
                children: [
                  const EmptyPanel(
                    title: "Modul tidak ditemukan",
                    body: "Modul ini tidak ada di MyAcademic atau sudah tidak tersedia.",
                    icon: Icons.search_off_outlined,
                  ),
                  FilledButton.icon(
                    onPressed: () => context.go("/app/akademik"),
                    icon: const Icon(Icons.arrow_back),
                    label: const Text("Kembali ke MyAcademic"),
                  ),
                ],
              )
            : ListView(
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
                children: [
                  _ModuleNotice(isDemo: isDemo),
                  const SizedBox(height: 16),
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(20),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Icon(
                                _moduleIcon(item.icon),
                                color: Theme.of(context).colorScheme.primary,
                              ),
                              const SizedBox(width: 8),
                              Expanded(child: Text("${item.title} · pintasan saja")),
                            ],
                          ),
                          const SizedBox(height: 16),
                          Text(
                            "Tampilan modul belum tersedia",
                            style: Theme.of(context).textTheme.titleLarge?.copyWith(
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          const SizedBox(height: 8),
                          Text(
                            "${item.description} Isi layanan ini belum dapat ditampilkan karena integrasi resmi belum tersedia.",
                            style: TextStyle(
                              color: Theme.of(context).extension<CampusColors>()!.muted,
                            ),
                          ),
                          const SizedBox(height: 16),
                          SizedBox(
                            width: double.infinity,
                            height: 48,
                            child: OutlinedButton.icon(
                              onPressed: () => context.go("/app/akademik"),
                              icon: const Icon(Icons.arrow_back),
                              label: const Text("Kembali ke MyAcademic"),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
      ),
    );
  }
}

class _ModuleNotice extends StatelessWidget {
  const _ModuleNotice({required this.isDemo});

  final bool isDemo;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.all(12),
    decoration: BoxDecoration(
      color: Theme.of(context).colorScheme.secondaryContainer,
      borderRadius: BorderRadius.circular(12),
    ),
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(
          isDemo ? Icons.visibility_outlined : Icons.info_outline,
          semanticLabel: "Informasi MyAcademic",
        ),
        const SizedBox(width: 8),
        const Expanded(
          child: Text(
            "Pintasan ini hanya metadata. Isi setiap modul belum tersedia dan bukan integrasi resmi kampus.",
          ),
        ),
      ],
    ),
  );
}

class _ModuleCard extends StatelessWidget {
  const _ModuleCard({required this.module});

  final AcademicModule module;

  @override
  Widget build(BuildContext context) => Card(
    child: ListTile(
      minVerticalPadding: 12,
      leading: CircleAvatar(
        backgroundColor: Theme.of(context).colorScheme.secondaryContainer,
        child: Icon(_moduleIcon(module.icon), semanticLabel: module.title),
      ),
      title: Text(module.title, maxLines: 2, overflow: TextOverflow.ellipsis),
      subtitle: Padding(
        padding: const EdgeInsets.only(top: 4),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(module.description),
            const SizedBox(height: 6),
            const Text("Belum tersedia"),
          ],
        ),
      ),
      trailing: const Icon(Icons.chevron_right),
      isThreeLine: true,
      onTap: () => context.push("/app/akademik/${module.slug}"),
    ),
  );
}

IconData _moduleIcon(String name) => switch (name) {
  "QrCode" => Icons.qr_code_rounded,
  "IdCard" => Icons.badge_outlined,
  "Wallet" => Icons.account_balance_wallet_outlined,
  "ClipboardList" => Icons.assignment_outlined,
  "FileText" => Icons.description_outlined,
  "GraduationCap" => Icons.school_outlined,
  "MessagesSquare" => Icons.forum_outlined,
  "CalendarRange" => Icons.calendar_month_outlined,
  _ => Icons.grid_view_rounded,
};

String _errorMessage(Object error) {
  if (error is AppError) return error.message;
  final message = error.toString();
  if (_isOffline(error)) return "Periksa koneksi internet atau pastikan server sedang berjalan.";
  return message;
}

bool _isOffline(Object error) {
  final message = error.toString().toLowerCase();
  return message.contains("socketexception") || message.contains("connection error");
}
