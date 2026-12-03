import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:go_router/go_router.dart";
import "package:intl/intl.dart";

import "../../../core/providers.dart";
import "../../../core/config/campus_datetime.dart";
import "../../../core/theme/campus_theme.dart";
import "../../../core/widgets/async_panel.dart";
import "../../auth/presentation/auth_controller.dart";
import "../data/home_repository.dart";
import "../domain/campus_models.dart";

class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(homeDataProvider);
    return state.when(
      loading: () => const Center(child: CircularProgressIndicator()),
      error: (error, _) => AsyncPanel(
        title: "Data belum dapat dimuat",
        body: _message(error),
        offline: true,
        onRetry: () => ref.invalidate(homeDataProvider),
      ),
      data: (data) => _HomeContent(data: data, demo: ref.watch(authControllerProvider).isDemo),
    );
  }

  String _message(Object error) {
    final text = error.toString();
    if (text.contains("SocketException") || text.contains("connection error")) {
      return "Periksa koneksi internet atau pastikan server lokal sedang berjalan.";
    }
    return text;
  }
}

class _HomeContent extends ConsumerWidget {
  const _HomeContent({required this.data, required this.demo});

  final HomeData data;
  final bool demo;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final now = CampusDateTime.now();
    final today =
        data.events
            .where((event) => DateUtils.isSameDay(CampusDateTime.inJakarta(event.startsAt), now))
            .toList()
          ..sort((a, b) => a.startsAt.compareTo(b.startsAt));
    final dueSoon = data.tasks.where((task) => task.dueAt != null && task.status != "done").toList()
      ..sort((a, b) => a.dueAt!.compareTo(b.dueAt!));
    final colors = Theme.of(context).extension<CampusColors>()!;

    return RefreshIndicator(
      onRefresh: () async => ref.invalidate(homeDataProvider),
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 28),
        children: [
          if (demo) const SizedBox(height: 8),
          Text(
            DateFormat("EEEE, d MMMM", "id_ID").format(now),
            style: TextStyle(color: colors.muted),
          ),
          const SizedBox(height: 4),
          Text(
            "Halo, ${data.profile.name.split(" ").first}",
            style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 20),
          _SummaryCard(
            profile: data.profile,
            classesToday: today.length,
            tasksOpen: dueSoon.length,
          ),
          const SizedBox(height: 28),
          _SectionHeading(
            title: "Jadwal hari ini",
            action: "Lihat jadwal",
            onTap: () => context.go("/app/jadwal"),
          ),
          const SizedBox(height: 12),
          if (today.isEmpty)
            EmptyPanel(
              title: data.scheduleAvailable ? "Tidak ada kelas hari ini" : "Jadwal belum terhubung",
              body: data.scheduleAvailable
                  ? "Jadwal kelasmu akan tampil di sini."
                  : "Agenda akan tampil setelah API jadwal tersedia.",
              icon: Icons.event_available_outlined,
            )
          else
            ...today
                .take(3)
                .map(
                  (event) => Padding(
                    padding: const EdgeInsets.only(bottom: 10),
                    child: _EventCard(event: event),
                  ),
                ),
          const SizedBox(height: 18),
          _SectionHeading(
            title: "Tugas mendatang",
            action: "Lihat semua",
            onTap: () => context.go("/app/tugas"),
          ),
          const SizedBox(height: 12),
          if (dueSoon.isEmpty)
            const EmptyPanel(
              title: "Belum ada tenggat",
              body: "Tugas baru akan muncul di bagian ini.",
              icon: Icons.task_alt_rounded,
            )
          else
            ...dueSoon
                .take(3)
                .map(
                  (task) => Padding(
                    padding: const EdgeInsets.only(bottom: 10),
                    child: _TaskCard(task: task),
                  ),
                ),
        ],
      ),
    );
  }
}

class _SummaryCard extends StatelessWidget {
  const _SummaryCard({required this.profile, required this.classesToday, required this.tasksOpen});

  final Profile profile;
  final int classesToday;
  final int tasksOpen;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.all(20),
    decoration: BoxDecoration(color: CampusTheme.forest, borderRadius: BorderRadius.circular(20)),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            const Icon(Icons.school_outlined, color: Colors.white),
            const SizedBox(width: 8),
            Text(
              profile.role == "assistant" ? "Asisten lab" : "Ruang akademik",
              style: const TextStyle(color: Colors.white70),
            ),
          ],
        ),
        const SizedBox(height: 20),
        const Text("Hari ini", style: TextStyle(color: Colors.white70)),
        const SizedBox(height: 4),
        Text(
          "$classesToday kelas",
          style: Theme.of(context).textTheme.headlineMedium
              ?.copyWith(color: Colors.white, fontWeight: FontWeight.w700),
        ),
        const SizedBox(height: 16),
        Row(
          children: [
            const Icon(Icons.assignment_outlined, color: Color(0xFFF9B411), size: 20),
            const SizedBox(width: 8),
            Text(
              "$tasksOpen tugas perlu diperhatikan",
              style: const TextStyle(color: Colors.white),
            ),
          ],
        ),
      ],
    ),
  );
}

class _SectionHeading extends StatelessWidget {
  const _SectionHeading({required this.title, required this.action, required this.onTap});

  final String title;
  final String action;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Row(
    children: [
      Expanded(
        child: Text(
          title,
          style: Theme.of(context).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.w700),
        ),
      ),
      TextButton(onPressed: onTap, child: Text(action)),
    ],
  );
}

class _EventCard extends StatelessWidget {
  const _EventCard({required this.event});

  final ScheduleEvent event;

  @override
  Widget build(BuildContext context) {
    final time = DateFormat("HH:mm", "id_ID");
    final colors = Theme.of(context).extension<CampusColors>()!;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Row(
          children: [
            Container(
              width: 4,
              height: 48,
              decoration: BoxDecoration(
                color: Theme.of(context).colorScheme.primary,
                borderRadius: BorderRadius.circular(4),
              ),
            ),
            const SizedBox(width: 12),
            SizedBox(
              width: 58,
              child: Text(
                time.format(CampusDateTime.inJakarta(event.startsAt)),
                style: const TextStyle(
                  fontWeight: FontWeight.w700,
                  fontFeatures: [FontFeature.tabularFigures()],
                ),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(event.title, style: const TextStyle(fontWeight: FontWeight.w600)),
                  const SizedBox(height: 4),
                  Text(
                    "${event.courseCode} · ${event.room ?? "Ruang belum ditentukan"}",
                    style: TextStyle(color: colors.muted),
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

class _TaskCard extends StatelessWidget {
  const _TaskCard({required this.task});

  final CampusTask task;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).extension<CampusColors>()!;
    final dueAt = task.dueAt == null ? null : CampusDateTime.inJakarta(task.dueAt!);
    return Card(
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: () => context.push("/app/tugas/${Uri.encodeComponent(task.id)}"),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Row(
            children: [
              const CircleAvatar(
                backgroundColor: Color(0xFFE3F1E6),
                foregroundColor: CampusTheme.primary,
                child: Icon(Icons.description_outlined),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      task.title,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(fontWeight: FontWeight.w600),
                    ),
                    const SizedBox(height: 5),
                    Text(
                      dueAt == null
                          ? "Tanpa tenggat"
                          : "Tenggat ${DateFormat("d MMM, HH:mm", "id_ID").format(dueAt)}",
                      style: TextStyle(color: colors.muted),
                    ),
                  ],
                ),
              ),
              const Icon(Icons.chevron_right_rounded),
            ],
          ),
        ),
      ),
    );
  }
}
