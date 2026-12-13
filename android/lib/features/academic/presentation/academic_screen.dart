import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:go_router/go_router.dart";

import "../../../core/errors/app_error.dart";
import "../../../core/widgets/async_panel.dart";
import "../data/academic_providers.dart";
import "../data/academic_records_repository.dart";
import "../domain/academic_module.dart";
import "academic_calendar_screen.dart";
import "attendance_screen.dart";
import "consultation_screen.dart";
import "final_project_screen.dart";
import "finance_screen.dart";
import "khs_screen.dart";
import "krs_screen.dart";
import "student_card_screen.dart";

class AcademicScreen extends ConsumerWidget {
  const AcademicScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final profile = ref.watch(currentProfileProvider);
    return Scaffold(
      appBar: AppBar(title: const Text("MyAcademic")),
      body: profile.when(
        loading: () => const Center(
          child: CircularProgressIndicator(semanticsLabel: "Memuat profil"),
        ),
        error: (error, _) => _ModuleCatalogue(),
        data: (account) => account.role == "lecturer" || account.role == "admin"
            ? _StaffNotice(role: account.role)
            : _ModuleCatalogue(),
      ),
    );
  }
}

class _ModuleCatalogue extends ConsumerWidget {
  const _ModuleCatalogue();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final modules = ref.watch(academicModulesProvider);
    return modules.when(
      loading: () => const Center(child: CircularProgressIndicator()),
      error: (error, _) => AsyncPanel(
        title: "Daftar modul belum dapat dimuat",
        body: _errorMessage(error),
        offline: _isOffline(error),
        rateLimited: error is AppError && error.code == "RATE_LIMITED",
        onRetry: () => ref.invalidate(academicModulesProvider),
      ),
      data: (items) => ListView(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
        children: [
          const _ModuleNotice(),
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
    );
  }
}

class _StaffNotice extends StatelessWidget {
  const _StaffNotice({required this.role});

  final String role;

  @override
  Widget build(BuildContext context) => ListView(
    padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
    children: [
      _ModuleNotice(
        text: role == "lecturer"
            ? "Alat dosen (kelas, presensi, penilaian, RPS) tersedia di web CampusOS. Di aplikasi Anda tetap dapat membuka kelas dan kalender akademik."
            : "Alat admin tersedia di web CampusOS. Aplikasi Android tidak menampilkan layar staf.",
      ),
      const SizedBox(height: 16),
      Card(
        child: ListTile(
          minVerticalPadding: 12,
          leading: const Icon(Icons.calendar_month_outlined),
          title: const Text("Kalender Akademik"),
          subtitle: const Text("Tanggal penting semester"),
          trailing: const Icon(Icons.chevron_right),
          onTap: () => context.push("/app/akademik/kalender-akademik"),
        ),
      ),
      const SizedBox(height: 8),
      Card(
        child: ListTile(
          minVerticalPadding: 12,
          leading: const Icon(Icons.menu_book_outlined),
          title: const Text("Kelas"),
          subtitle: const Text("Kelas yang Anda ajar atau ikuti"),
          trailing: const Icon(Icons.chevron_right),
          onTap: () => context.go("/app/kelas"),
        ),
      ),
    ],
  );
}

class AcademicModuleScreen extends StatelessWidget {
  const AcademicModuleScreen({super.key, required this.slug});

  final String slug;

  @override
  Widget build(BuildContext context) {
    final screen = switch (slug) {
      "presensi-qr" => const AttendanceScreen(),
      "kartu-mahasiswa" => const StudentCardScreen(),
      "keuangan" => const FinanceScreen(),
      "krs" => const KrsScreen(),
      "khs" => const KhsScreen(),
      "tugas-akhir" => const FinalProjectScreen(),
      "konsultasi" => const ConsultationScreen(),
      "kalender-akademik" => const AcademicCalendarScreen(),
      _ => null,
    };
    if (screen != null) return screen;
    return Scaffold(
      appBar: AppBar(title: const Text("MyAcademic")),
      body: ListView(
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
      ),
    );
  }
}

class _ModuleNotice extends StatelessWidget {
  const _ModuleNotice({
    this.text = "Setiap modul membuka data resmi akun Anda. Tindakan perubahan tetap dilakukan di web CampusOS.",
  });

  final String text;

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
        Icon(Icons.info_outline, semanticLabel: "Informasi MyAcademic"),
        const SizedBox(width: 8),
        Expanded(child: Text(text)),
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
        child: Text(module.description),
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
  return "Periksa koneksi internet, lalu coba lagi.";
}

bool _isOffline(Object error) {
  if (error is AppError) return error.code == "OFFLINE";
  return true;
}
