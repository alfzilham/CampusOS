import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:go_router/go_router.dart";

import "../../features/auth/presentation/auth_controller.dart";
import "../../features/auth/presentation/login_screen.dart";
import "../../features/academic/presentation/academic_screen.dart";
import "../../features/academic/presentation/attendance_screen.dart";
import "../../features/academic/data/academic_records_repository.dart";
import "../../features/learning_tools/presentation/study_tools_screen.dart";
import "../../features/social/presentation/social_screen.dart";
import "../../features/installation/presentation/install_screen.dart";
import "../../features/assistant_lab/data/assistant_role_provider.dart";
import "../../features/assistant_lab/presentation/assistant_attendance_screen.dart";
import "../../features/assistant_lab/presentation/assistant_schedule_screen.dart";
import "../../features/documentation/presentation/documentation_screen.dart";
import "../../features/changelog/presentation/changelog_screen.dart";
import "../../features/account/presentation/account_screen.dart";
import "../../features/help/presentation/help_screen.dart";
import "../../features/home/presentation/home_screen.dart";
import "../../features/classes/presentation/classes_screen.dart";
import "../../features/chat/presentation/chat_screen.dart";
import "../../features/chat/presentation/chat_thread_screen.dart";
import "../../features/contracts/presentation/contracts_screen.dart";
import "../../features/explore/presentation/explore_screen.dart";
import "../../features/news/presentation/news_screen.dart";
import "../../features/media/presentation/media_screen.dart";
import "../../features/notifications/presentation/notifications_screen.dart";
import "../../features/schedule/presentation/calendar_screen.dart";
import "../../features/profile/presentation/profile_screen.dart";
import "../../features/rps/presentation/rps_screen.dart";
import "../../features/settings/presentation/settings_screen.dart";
import "../../features/schedule/presentation/schedule_screen.dart";
import "../../features/tasks/presentation/tasks_screen.dart";

final routerProvider = Provider<GoRouter>((ref) {
  final refresh = _AuthRefresh();
  ref.listen(authControllerProvider, (previous, next) => refresh.update());
  final router = GoRouter(
    initialLocation: "/app",
    refreshListenable: refresh,
    redirect: (context, state) {
      final authenticated = ref.read(authControllerProvider).isAuthenticated;
      final isLogin = state.uri.path == "/login";
      if (!authenticated && !isLogin) return "/login";
      if (authenticated && isLogin) return "/app";
      return null;
    },
    routes: [
      GoRoute(path: "/login", builder: (context, state) => const LoginScreen()),
      ShellRoute(
        builder: (context, state, child) => AppShell(location: state.uri.path, child: child),
        routes: [
          GoRoute(path: "/app", builder: (context, state) => const HomeScreen()),
          GoRoute(
            path: "/app/jadwal",
            builder: (context, state) => const ScheduleScreen(),
          ),
          GoRoute(path: "/app/kalender", builder: (context, state) => const CalendarScreen()),
          GoRoute(
            path: "/app/rps",
            builder: (context, state) => const RpsScreen(),
            routes: [
              GoRoute(
                path: ":offeringId",
                builder: (context, state) =>
                    RpsDetailScreen(offeringId: state.pathParameters["offeringId"]!),
              ),
            ],
          ),
          GoRoute(
            path: "/app/kontrak-kuliah",
            builder: (context, state) => const ContractsScreen(),
            routes: [
              GoRoute(
                path: ":offeringId",
                builder: (context, state) =>
                    ContractDetailScreen(offeringId: state.pathParameters["offeringId"]!),
              ),
            ],
          ),
          GoRoute(path: "/app/jelajah", builder: (context, state) => const ExploreScreen()),
          GoRoute(
            path: "/app/obrolan",
            builder: (context, state) => const ChatScreen(),
            routes: [
              GoRoute(
                path: ":conversationId",
                builder: (context, state) => ChatThreadScreen(
                  conversationId: state.pathParameters["conversationId"]!,
                ),
              ),
            ],
          ),
          GoRoute(path: "/app/media", builder: (context, state) => const MediaScreen()),
          GoRoute(
            path: "/app/akademik",
            builder: (context, state) => const AcademicScreen(),
            routes: [
              GoRoute(
                path: ":moduleSlug",
                builder: (context, state) => AcademicModuleScreen(
                  slug: state.pathParameters["moduleSlug"]!,
                ),
              ),
            ],
          ),
          GoRoute(
            path: "/app/alat-belajar",
            builder: (context, state) => const StudyToolsScreen(),
            routes: [
              GoRoute(
                path: ":toolId",
                builder: (context, state) => StudyToolScreen(
                  toolId: state.pathParameters["toolId"]!,
                ),
              ),
            ],
          ),
          GoRoute(path: "/app/sosial", builder: (context, state) => const SocialScreen()),
          GoRoute(path: "/app/install", builder: (context, state) => const InstallScreen()),
          GoRoute(
            path: "/app/dokumentasi",
            builder: (context, state) => const DocumentationScreen(),
          ),
          GoRoute(
            path: "/app/changelog",
            builder: (context, state) => const ChangelogScreen(),
          ),
          GoRoute(
            path: "/app/asisten-lab/absensi",
            builder: (context, state) => const AssistantAttendanceScreen(),
          ),
          GoRoute(
            path: "/app/asisten-lab/jadwal",
            builder: (context, state) => const AssistantScheduleScreen(),
          ),
          GoRoute(path: "/app/absensi", builder: (context, state) => const AttendanceScreen()),
          GoRoute(
            path: "/app/berita",
            builder: (context, state) => const NewsScreen(),
            routes: [
              GoRoute(
                path: ":slug",
                builder: (context, state) => NewsDetailScreen(
                  slug: state.pathParameters["slug"]!,
                ),
              ),
            ],
          ),
          GoRoute(
            path: "/app/kelas",
            builder: (context, state) => const ClassesScreen(),
            routes: [
              GoRoute(path: "arsip", builder: (context, state) => const ArchivedClassesScreen()),
              GoRoute(
                path: ":classId",
                builder: (context, state) => ClassDetailScreen(
                  classId: state.pathParameters["classId"]!,
                ),
                routes: [
                  GoRoute(
                    path: "presensi",
                    builder: (context, state) => ClassAttendanceScreen(
                      classId: state.pathParameters["classId"]!,
                    ),
                  ),
                ],
              ),
            ],
          ),
          GoRoute(
            path: "/app/tugas",
            builder: (context, state) => const TasksScreen(),
            routes: [
              GoRoute(
                path: ":taskId",
                builder: (context, state) =>
                    TaskDetailScreen(taskId: state.pathParameters["taskId"]!),
              ),
            ],
          ),
          GoRoute(path: "/app/lainnya", builder: (context, state) => const MoreScreen()),
          GoRoute(path: "/app/profil", builder: (context, state) => const ProfileScreen()),
          GoRoute(path: "/app/akun", builder: (context, state) => const AccountScreen()),
          GoRoute(path: "/app/bantuan", builder: (context, state) => const HelpScreen()),
          GoRoute(
            path: "/app/pengaturan",
            builder: (context, state) => const SettingsScreen(),
          ),
          GoRoute(
            path: "/app/notifikasi",
            builder: (context, state) => const NotificationsScreen(),
          ),
        ],
      ),
    ],
    errorBuilder: (context, state) => Scaffold(
      appBar: AppBar(title: const Text("Halaman tidak ditemukan")),
      body: Center(
        child: FilledButton(
          onPressed: () => context.go("/app"),
          child: const Text("Kembali ke beranda"),
        ),
      ),
    ),
  );
  ref.onDispose(() {
    router.dispose();
    refresh.dispose();
  });
  return router;
});

class _AuthRefresh extends ChangeNotifier {
  void update() => notifyListeners();
}

class AppShell extends ConsumerWidget {
  const AppShell({super.key, required this.location, required this.child});

  final String location;
  final Widget child;

  int get _index {
    if (location.startsWith("/app/jadwal") || location.startsWith("/app/kalender")) return 1;
    if (location.startsWith("/app/kelas")) return 2;
    if (location.startsWith("/app/tugas")) return 3;
    if (location == "/app" || location == "/app/") return 0;
    return 4;
  }

  static const _destinations = [
    NavigationDestination(
      icon: Icon(Icons.home_outlined),
      selectedIcon: Icon(Icons.home_rounded),
      label: "Beranda",
    ),
    NavigationDestination(
      icon: Icon(Icons.calendar_month_outlined),
      selectedIcon: Icon(Icons.calendar_month_rounded),
      label: "Jadwal",
    ),
    NavigationDestination(
      icon: Icon(Icons.menu_book_outlined),
      selectedIcon: Icon(Icons.menu_book_rounded),
      label: "Kelas",
    ),
    NavigationDestination(
      icon: Icon(Icons.assignment_outlined),
      selectedIcon: Icon(Icons.assignment_rounded),
      label: "Tugas",
    ),
    NavigationDestination(
      icon: Icon(Icons.more_horiz_rounded),
      selectedIcon: Icon(Icons.more_horiz_rounded),
      label: "Lainnya",
    ),
  ];

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final auth = ref.watch(authControllerProvider);
    return Scaffold(
      body: Column(
        children: [
          if (auth.missingWriteScope)
            _ScopeUpgradeBanner(
              busy: auth.isLoading,
              onReauthenticate: () => ref.read(authControllerProvider.notifier).reauthenticate(),
            ),
          Expanded(child: child),
        ],
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _index,
        destinations: _destinations,
        onDestinationSelected: (index) =>
            context.go(["/app", "/app/jadwal", "/app/kelas", "/app/tugas", "/app/lainnya"][index]),
      ),
    );
  }
}

class _ScopeUpgradeBanner extends StatelessWidget {
  const _ScopeUpgradeBanner({required this.busy, required this.onReauthenticate});

  final bool busy;
  final VoidCallback onReauthenticate;

  @override
  Widget build(BuildContext context) => SafeArea(
    bottom: false,
    child: Container(
      margin: const EdgeInsets.fromLTRB(16, 8, 16, 4),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Theme.of(context).colorScheme.secondaryContainer,
        borderRadius: BorderRadius.circular(12),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Icon(Icons.lock_outline_rounded),
          const SizedBox(width: 8),
          const Expanded(
            child: Text(
              "Sesi Anda belum memiliki izin tindakan akademik. Masuk lagi untuk memperbaruinya.",
            ),
          ),
          const SizedBox(width: 8),
          TextButton(
            onPressed: busy ? null : onReauthenticate,
            child: Text(busy ? "Menghubungkan…" : "Masuk lagi"),
          ),
        ],
      ),
    ),
  );
}

class ModuleScreen extends StatelessWidget {
  const ModuleScreen({super.key, required this.title, required this.body, required this.icon});

  final String title;
  final String body;
  final IconData icon;

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: Text(title)),
    body: Center(
      child: Padding(
        padding: const EdgeInsets.all(28),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, size: 48, color: Theme.of(context).colorScheme.primary),
            const SizedBox(height: 16),
            Text(title, style: Theme.of(context).textTheme.headlineSmall),
            const SizedBox(height: 8),
            Text(body, textAlign: TextAlign.center),
            const SizedBox(height: 12),
            Text(
              "Fitur belum tersedia",
              style: Theme.of(context).textTheme.labelLarge?.copyWith(
                color: Theme.of(context).colorScheme.primary,
              ),
            ),
          ],
        ),
      ),
    ),
  );
}

class MoreScreen extends ConsumerWidget {
  const MoreScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final assistant = ref
        .watch(assistantRoleProvider)
        .when(
          data: (isAssistant) => isAssistant,
          loading: () => false,
          error: (error, stackTrace) => false,
        );
    return Scaffold(
      appBar: AppBar(title: const Text("Lainnya")),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            child: ListTile(
              leading: const CircleAvatar(child: Icon(Icons.person_outline)),
              title: const Text("Akun CampusOS"),
              subtitle: const Text("Profil akademik"),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => context.push("/app/profil"),
            ),
          ),
          if (ref.watch(currentProfileProvider).value?.role case final role?
              when role == "lecturer" || role == "admin") ...[
            const SizedBox(height: 8),
            Card(
              child: ListTile(
                leading: const Icon(Icons.computer_outlined),
                title: const Text("Alat staf tersedia di web"),
                subtitle: Text(
                  role == "lecturer"
                      ? "Kelola kelas, presensi dan penilaian di web CampusOS."
                      : "Panel admin hanya tersedia di web CampusOS.",
                ),
              ),
            ),
          ],
          const SizedBox(height: 20),
          Text("INFORMASI", style: Theme.of(context).textTheme.labelMedium),
          const SizedBox(height: 8),
          Card(
            child: ListTile(
              leading: const Icon(Icons.newspaper_outlined),
              title: const Text("Berita"),
              subtitle: const Text("Kabar pendidikan dan berita kampus"),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => context.push("/app/berita"),
            ),
          ),
          const SizedBox(height: 20),
          Text("AKADEMIK", style: Theme.of(context).textTheme.labelMedium),
          const SizedBox(height: 8),
          Card(
            child: ListTile(
              leading: const Icon(Icons.calendar_month_outlined),
              title: const Text("Kalender"),
              subtitle: const Text("Lihat agenda per tanggal"),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => context.push("/app/kalender"),
            ),
          ),
          const SizedBox(height: 8),
          Card(
            child: ListTile(
              leading: const Icon(Icons.fact_check_outlined),
              title: const Text("Absensi"),
              subtitle: const Text("Ringkasan kehadiran per kelas"),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => context.push("/app/absensi"),
            ),
          ),
          const SizedBox(height: 8),
          Card(
            child: ListTile(
              leading: const Icon(Icons.description_outlined),
              title: const Text("RPS"),
              subtitle: const Text("Rencana pembelajaran semester"),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => context.push("/app/rps"),
            ),
          ),
          const SizedBox(height: 8),
          Card(
            child: ListTile(
              leading: const Icon(Icons.draw_outlined),
              title: const Text("Kontrak kuliah"),
              subtitle: const Text("Informasi kontrak per mata kuliah"),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => context.push("/app/kontrak-kuliah"),
            ),
          ),
          const SizedBox(height: 8),
          Card(
            child: ListTile(
              leading: const Icon(Icons.grid_view_rounded),
              title: const Text("MyAcademic"),
              subtitle: const Text("Pintasan modul akademik kampus"),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => context.push("/app/akademik"),
            ),
          ),
          const SizedBox(height: 20),
          if (assistant) ...[
            Text("ASISTEN LAB", style: Theme.of(context).textTheme.labelMedium),
            const SizedBox(height: 8),
            Card(
              child: Column(
                children: [
                  ListTile(
                    leading: const Icon(Icons.fact_check_outlined),
                    title: const Text("Absensi asisten"),
                    subtitle: const Text("Ringkasan presensi pendampingan"),
                    trailing: const Icon(Icons.chevron_right),
                    onTap: () => context.push("/app/asisten-lab/absensi"),
                  ),
                  const Divider(height: 1, indent: 56),
                  ListTile(
                    leading: const Icon(Icons.science_outlined),
                    title: const Text("Jadwal asisten"),
                    subtitle: const Text("Pertemuan praktikum yang didampingi"),
                    trailing: const Icon(Icons.chevron_right),
                    onTap: () => context.push("/app/asisten-lab/jadwal"),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 20),
          ],
          Text("KELAS & KOMUNIKASI", style: Theme.of(context).textTheme.labelMedium),
          const SizedBox(height: 8),
          Card(
            child: ListTile(
              leading: const Icon(Icons.explore_outlined),
              title: const Text("Jelajah"),
              subtitle: const Text("Contoh kelas Kelas Merdeka dan SPADA"),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => context.push("/app/jelajah"),
            ),
          ),
          const SizedBox(height: 8),
          Card(
            child: ListTile(
              leading: const Icon(Icons.forum_outlined),
              title: const Text("Obrolan"),
              subtitle: const Text("Contoh pesan dengan teman sekelas"),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => context.push("/app/obrolan"),
            ),
          ),
          const SizedBox(height: 8),
          Card(
            child: ListTile(
              leading: const Icon(Icons.newspaper_outlined),
              title: const Text("Berita"),
              subtitle: const Text("Berita kampus dan kabar pendidikan"),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => context.push("/app/berita"),
            ),
          ),
          const SizedBox(height: 8),
          Card(
            child: ListTile(
              leading: const Icon(Icons.auto_awesome_outlined),
              title: const Text("Alat belajar"),
              subtitle: const Text("Pratinjau statis tanpa AI"),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => context.push("/app/alat-belajar"),
            ),
          ),
          const SizedBox(height: 8),
          Card(
            child: ListTile(
              leading: const Icon(Icons.folder_open_outlined),
              title: const Text("Media"),
              subtitle: const Text("Berkas yang pernah Anda unggah"),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => context.push("/app/media"),
            ),
          ),
          const SizedBox(height: 20),
          Text("AKUN", style: Theme.of(context).textTheme.labelMedium),
          const SizedBox(height: 8),
          Card(
            child: Column(
              children: [
                ListTile(
                  leading: const Icon(Icons.person_outline_rounded),
                  title: const Text("Profil"),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => context.push("/app/profil"),
                ),
                const Divider(height: 1, indent: 56),
                ListTile(
                  leading: const Icon(Icons.manage_accounts_outlined),
                  title: const Text("Kelola akun"),
                  subtitle: const Text("Koneksi sumber data, privasi, dan sesi"),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => context.push("/app/akun"),
                ),
                const Divider(height: 1, indent: 56),
                ListTile(
                  leading: const Icon(Icons.notifications_none_rounded),
                  title: const Text("Notifikasi"),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => context.go("/app/notifikasi"),
                ),
                const Divider(height: 1, indent: 56),
                ListTile(
                  leading: const Icon(Icons.settings_outlined),
                  title: const Text("Pengaturan"),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => context.push("/app/pengaturan"),
                ),
              ],
            ),
          ),
          const SizedBox(height: 20),
          Text("BANTUAN", style: Theme.of(context).textTheme.labelMedium),
          const SizedBox(height: 8),
          Card(
            child: Column(
              children: [
                ListTile(
                  leading: const Icon(Icons.menu_book_outlined),
                  title: const Text("Dokumentasi"),
                  subtitle: const Text("Panduan dan batasan fitur CampusOS"),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => context.push("/app/dokumentasi"),
                ),
                const Divider(height: 1, indent: 56),
                ListTile(
                  leading: const Icon(Icons.help_outline_rounded),
                  title: const Text("Bantuan"),
                  subtitle: const Text("Pertanyaan umum dan masukan simulasi"),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => context.push("/app/bantuan"),
                ),
                const Divider(height: 1, indent: 56),
                ListTile(
                  leading: const Icon(Icons.history_rounded),
                  title: const Text("Catatan perubahan"),
                  subtitle: const Text("Ringkasan pembaruan aplikasi"),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => context.push("/app/changelog"),
                ),
                const Divider(height: 1, indent: 56),
                ListTile(
                  leading: const Icon(Icons.download_outlined),
                  title: const Text("Pasang aplikasi"),
                  subtitle: const Text("Panduan untuk Android dan Chrome"),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => context.push("/app/install"),
                ),
                const Divider(height: 1, indent: 56),
                ListTile(
                  leading: const Icon(Icons.share_outlined),
                  title: const Text("Sosial"),
                  subtitle: const Text("Tautan resmi CampusOS yang terverifikasi"),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => context.push("/app/sosial"),
                ),
              ],
            ),
          ),
          const SizedBox(height: 24),
          OutlinedButton.icon(
            onPressed: () => ref.read(authControllerProvider.notifier).signOut(),
            icon: const Icon(Icons.logout_rounded),
            label: const Text("Keluar"),
          ),
        ],
      ),
    );
  }
}
