import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:go_router/go_router.dart";

import "../../features/auth/presentation/auth_controller.dart";
import "../../features/auth/presentation/login_screen.dart";
import "../../features/home/presentation/home_screen.dart";
import "../../features/tasks/presentation/tasks_screen.dart";
import "../providers.dart";
import "../theme/campus_theme.dart";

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
            builder: (context, state) => const ModuleScreen(
              title: "Jadwal",
              body: "Layar agenda dan jadwal semester akan tersedia berikutnya.",
              icon: Icons.calendar_month_rounded,
            ),
          ),
          GoRoute(
            path: "/app/kelas",
            builder: (context, state) => const ModuleScreen(
              title: "Kelas",
              body: "Daftar kelas akan tersedia setelah API kelas ditambahkan.",
              icon: Icons.menu_book_rounded,
            ),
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
          GoRoute(
            path: "/app/pengaturan",
            builder: (context, state) => const ModuleScreen(
              title: "Pengaturan",
              body: "Preferensi akun akan tersedia pada tahap berikutnya.",
              icon: Icons.settings_outlined,
            ),
          ),
          GoRoute(
            path: "/app/notifikasi",
            builder: (context, state) => const ModuleScreen(
              title: "Notifikasi",
              body: "API notifikasi belum tersedia.",
              icon: Icons.notifications_none_rounded,
            ),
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
    if (location.startsWith("/app/jadwal")) return 1;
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
  Widget build(BuildContext context, WidgetRef ref) => Scaffold(
    body: Column(
      children: [
        if (ref.watch(authControllerProvider).isDemo)
          SafeArea(
            bottom: false,
            child: Container(
              margin: const EdgeInsets.fromLTRB(16, 8, 16, 4),
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              decoration: BoxDecoration(
                color: const Color(0xFFFFF3CE),
                borderRadius: BorderRadius.circular(12),
              ),
              child: const Row(
                children: [
                  Icon(Icons.visibility_outlined, size: 18, color: Color(0xFF694700)),
                  SizedBox(width: 8),
                  Expanded(child: Text("Mode demo · seluruh data bersifat fiktif")),
                ],
              ),
            ),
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
            Icon(icon, size: 48, color: CampusTheme.primary),
            const SizedBox(height: 16),
            Text(title, style: Theme.of(context).textTheme.headlineSmall),
            const SizedBox(height: 8),
            Text(body, textAlign: TextAlign.center),
            const SizedBox(height: 12),
            Text(
              "Fitur belum tersedia",
              style: Theme.of(context).textTheme.labelLarge?.copyWith(color: CampusTheme.primary),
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
    final auth = ref.watch(authControllerProvider);
    return Scaffold(
      appBar: AppBar(title: const Text("Lainnya")),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            child: ListTile(
              leading: const CircleAvatar(child: Icon(Icons.person_outline)),
              title: Text(auth.isDemo ? "Mahasiswa Demo" : "Akun CampusOS"),
              subtitle: Text(auth.isDemo ? "Mode demo fiktif" : "Profil akademik"),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => context.go("/app/profil"),
            ),
          ),
          const SizedBox(height: 20),
          Text("AKUN", style: Theme.of(context).textTheme.labelMedium),
          const SizedBox(height: 8),
          Card(
            child: Column(
              children: [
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
                  onTap: () => context.go("/app/pengaturan"),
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

class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final profile = ref.watch(homeDataProvider);
    return Scaffold(
      appBar: AppBar(title: const Text("Profil")),
      body: profile.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, _) => Center(child: Text(error.toString())),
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
