import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:go_router/go_router.dart";
import "package:intl/intl.dart";

import "../../../core/config/campus_datetime.dart";
import "../../../core/errors/app_error.dart";
import "../../../core/theme/campus_theme.dart";
import "../../../core/widgets/async_panel.dart";
import "../data/classes_repository.dart";
import "../domain/campus_class.dart";

class ClassesScreen extends ConsumerWidget {
  const ClassesScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final provider = classCatalogProvider(false);
    return Scaffold(
      appBar: AppBar(title: const Text("Kelas")),
      body: _classData(
        ref.watch(provider),
        onRetry: () => ref.invalidate(provider),
        builder: (classes) {
          final active = classes.where((course) => !course.archived).toList();
          return ListView(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
            children: [
              Text("Daftar kelas", style: Theme.of(context).textTheme.headlineMedium),
              const SizedBox(height: 6),
              Text(
                "Kelas yang Anda ikuti pada periode berjalan.",
                style: TextStyle(color: Theme.of(context).extension<CampusColors>()!.muted),
              ),
              const SizedBox(height: 20),
              if (active.isEmpty)
                const EmptyPanel(
                  title: "Belum ada kelas",
                  body: "Kelas pada periode ini akan muncul setelah sumber data menyediakannya.",
                  icon: Icons.menu_book_outlined,
                )
              else
                ...active.map(
                  (course) => Padding(
                    padding: const EdgeInsets.only(bottom: 12),
                    child: _ClassCard(course: course),
                  ),
                ),
              const SizedBox(height: 8),
              Card(
                child: ListTile(
                  minTileHeight: 56,
                  leading: const Icon(Icons.archive_outlined),
                  title: const Text("Kelas diarsipkan"),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => context.push("/app/kelas/arsip"),
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}

class ArchivedClassesScreen extends ConsumerWidget {
  const ArchivedClassesScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final provider = classCatalogProvider(true);
    return Scaffold(
      appBar: AppBar(title: const Text("Kelas diarsipkan")),
      body: _classData(
        ref.watch(provider),
        onRetry: () => ref.invalidate(provider),
        builder: (classes) {
          final archived = classes.where((course) => course.archived).toList();
          return archived.isEmpty
              ? const EmptyPanel(
                  title: "Belum ada kelas yang diarsipkan",
                  body: "Kelas dari periode sebelumnya akan muncul di sini.",
                  icon: Icons.archive_outlined,
                )
              : ListView(
                  padding: const EdgeInsets.all(16),
                  children: [
                    Text(
                      "Kelas dari periode sebelumnya. Kelas arsip hanya dapat dilihat.",
                      style: TextStyle(color: Theme.of(context).extension<CampusColors>()!.muted),
                    ),
                    const SizedBox(height: 16),
                    ...archived.map(
                      (course) => Padding(
                        padding: const EdgeInsets.only(bottom: 12),
                        child: _ClassCard(course: course),
                      ),
                    ),
                  ],
                );
        },
      ),
    );
  }
}

class ClassDetailScreen extends ConsumerStatefulWidget {
  const ClassDetailScreen({super.key, required this.classId});

  final String classId;

  @override
  ConsumerState<ClassDetailScreen> createState() => _ClassDetailScreenState();
}

class _ClassDetailScreenState extends ConsumerState<ClassDetailScreen> {
  String _section = "Sesi";

  @override
  Widget build(BuildContext context) {
    final provider = classDetailProvider(widget.classId);
    final muted = Theme.of(context).extension<CampusColors>()!.muted;
    return Scaffold(
      appBar: AppBar(title: const Text("Detail kelas")),
      body: _detailData(
        ref.watch(provider),
        onRetry: () => ref.invalidate(provider),
        builder: (course) => ListView(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
          children: [
            Text(
              "${course.code} · Kelas ${course.section} · ${course.credits} SKS",
              style: Theme.of(context).textTheme.labelLarge,
            ),
            const SizedBox(height: 4),
            Text(course.title, style: Theme.of(context).textTheme.headlineSmall),
            const SizedBox(height: 4),
            Text(course.termLabel, style: TextStyle(color: muted)),
            const SizedBox(height: 12),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                OutlinedButton.icon(
                  onPressed: () => context.push("/app/rps/${course.id}"),
                  icon: const Icon(Icons.description_outlined),
                  label: const Text("RPS"),
                ),
                OutlinedButton.icon(
                  onPressed: () => context.push("/app/kontrak-kuliah/${course.id}"),
                  icon: const Icon(Icons.draw_outlined),
                  label: const Text("Kontrak"),
                ),
              ],
            ),
            if (course.archived) ...[
              const SizedBox(height: 12),
              const _NoticeCard(
                title: "Kelas diarsipkan",
                body: "Kelas ini hanya dapat dilihat.",
                icon: Icons.archive_outlined,
              ),
            ],
            const SizedBox(height: 20),
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: SegmentedButton<String>(
                segments: [
                  for (final section in const ["Sesi", "Asesmen", "Peserta", "Kelompok", "Info"])
                    ButtonSegment(value: section, label: Text(section)),
                ],
                selected: {_section},
                onSelectionChanged: (selection) => setState(() => _section = selection.first),
                showSelectedIcon: false,
              ),
            ),
            const SizedBox(height: 16),
            switch (_section) {
              "Sesi" => _SessionsList(course: course),
              "Asesmen" => const _EmptySection(
                title: "Tugas kelas belum tersedia",
                body: "Data tugas dari API dibaca terpisah dan belum ditautkan dengan kelas ini.",
              ),
              "Peserta" => const _EmptySection(
                title: "Daftar peserta belum tersedia",
                body: "API kelas saat ini tidak menyertakan daftar peserta.",
              ),
              "Kelompok" => const _EmptySection(
                title: "Data kelompok belum tersedia",
                body: "Aplikasi tidak membuat data kelompok yang belum disediakan sumber kelas.",
              ),
              _ => _ClassInfo(course: course),
            },
          ],
        ),
      ),
    );
  }
}

class ClassAttendanceScreen extends StatelessWidget {
  const ClassAttendanceScreen({super.key, required this.classId});

  final String classId;

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text("Detail presensi")),
    body: const _UnavailableNotice(
      title: "Riwayat presensi belum tersedia",
      body: "Detail kehadiran per pertemuan sedang disiapkan. Gunakan sistem resmi kampus untuk presensi.",
      icon: Icons.fact_check_outlined,
    ),
  );
}

Widget _classData(
  AsyncValue<List<CampusClass>> value, {
  required VoidCallback onRetry,
  required Widget Function(List<CampusClass>) builder,
}) => value.when(
  loading: () => const Center(child: CircularProgressIndicator(semanticsLabel: "Memuat kelas")),
  error: (error, stack) => AsyncPanel(
    title: "Data kelas belum dapat dimuat",
    body: _errorMessage(error),
    onRetry: onRetry,
    offline: error is! AppError || error.code == "OFFLINE",
  ),
  data: builder,
);

Widget _detailData(
  AsyncValue<CampusClass> value, {
  required VoidCallback onRetry,
  required Widget Function(CampusClass) builder,
}) => value.when(
  loading: () => const Center(child: CircularProgressIndicator(semanticsLabel: "Memuat kelas")),
  error: (error, stack) => AsyncPanel(
    title: "Detail kelas belum dapat dimuat",
    body: _errorMessage(error),
    onRetry: onRetry,
    offline: error is! AppError || error.code == "OFFLINE",
  ),
  data: builder,
);

String _errorMessage(Object error) =>
    error is AppError ? error.message : "Periksa koneksi internet, lalu coba lagi.";

class _UnavailableNotice extends StatelessWidget {
  const _UnavailableNotice({required this.title, required this.body, required this.icon});

  final String title;
  final String body;
  final IconData icon;

  @override
  Widget build(BuildContext context) => Center(
    child: Padding(
      padding: const EdgeInsets.all(28),
      child: _NoticeCard(title: title, body: body, icon: icon),
    ),
  );
}

class _ClassCard extends StatelessWidget {
  const _ClassCard({required this.course});

  final CampusClass course;

  @override
  Widget build(BuildContext context) {
    final muted = Theme.of(context).extension<CampusColors>()!.muted;
    return Card(
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () => context.push("/app/kelas/${course.id}"),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                "${course.code} · Kelas ${course.section} · ${course.credits} SKS",
                style: TextStyle(color: muted, fontWeight: FontWeight.w600),
              ),
              const SizedBox(height: 4),
              Text(course.title, style: Theme.of(context).textTheme.titleMedium),
              const SizedBox(height: 8),
              Text(course.termLabel, style: TextStyle(color: muted)),
              if (course.events.isNotEmpty) ...[
                const SizedBox(height: 4),
                Text("${course.events.length} jadwal pertemuan", style: TextStyle(color: muted)),
              ],
              if (course.archived) ...[
                const Divider(height: 24),
                Text("Kelas diarsipkan", style: TextStyle(color: muted)),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

class _SessionsList extends StatelessWidget {
  const _SessionsList({required this.course});

  final CampusClass course;

  @override
  Widget build(BuildContext context) {
    if (course.events.isEmpty) {
      return const _EmptySection(
        title: "Daftar sesi belum tersedia",
        body: "Jadwal pertemuan akan muncul setelah kelas menyediakannya.",
      );
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text("Jadwal pertemuan", style: Theme.of(context).textTheme.titleMedium),
        const SizedBox(height: 8),
        ...course.events.map(
          (event) => Padding(
            padding: const EdgeInsets.only(bottom: 8),
            child: _MeetingCard(event: event),
          ),
        ),
      ],
    );
  }
}

class _MeetingCard extends StatelessWidget {
  const _MeetingCard({required this.event});

  final CampusClassEvent event;

  @override
  Widget build(BuildContext context) {
    final start = CampusDateTime.inJakarta(event.startsAt);
    final end = event.endsAt == null ? null : CampusDateTime.inJakarta(event.endsAt!);
    final date = DateFormat("EEEE, d MMMM y", "id_ID").format(start);
    final startTime = DateFormat("HH:mm", "id_ID").format(start);
    final endTime = end == null ? null : DateFormat("HH:mm", "id_ID").format(end);
    final details = [
      "$startTime${endTime == null ? "" : "–$endTime"}",
      event.kind,
      event.room,
    ].whereType<String>().join(" · ");
    return Card(
      child: ListTile(
        minTileHeight: 64,
        leading: const Icon(Icons.calendar_month_outlined),
        title: Text(date),
        subtitle: Text(details),
      ),
    );
  }
}

class _ClassInfo extends StatelessWidget {
  const _ClassInfo({required this.course});

  final CampusClass course;

  @override
  Widget build(BuildContext context) {
    final muted = Theme.of(context).extension<CampusColors>()!.muted;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text("Informasi kelas", style: Theme.of(context).textTheme.titleMedium),
            const SizedBox(height: 12),
            for (final row in <(String, String)>[
              ("Kode", course.code),
              ("Kelas", course.section),
              ("Periode", course.termLabel),
              ("SKS", "${course.credits}"),
              ("Sumber", course.source),
            ])
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 4),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    SizedBox(
                      width: 76,
                      child: Text(row.$1, style: TextStyle(color: muted)),
                    ),
                    Expanded(child: Text(row.$2)),
                  ],
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _EmptySection extends StatelessWidget {
  const _EmptySection({required this.title, required this.body});

  final String title;
  final String body;

  @override
  Widget build(BuildContext context) =>
      EmptyPanel(title: title, body: body, icon: Icons.info_outline);
}

class _NoticeCard extends StatelessWidget {
  const _NoticeCard({required this.title, required this.body, required this.icon});

  final String title;
  final String body;
  final IconData icon;

  @override
  Widget build(BuildContext context) => Card(
    child: Padding(
      padding: const EdgeInsets.all(20),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 36, color: Theme.of(context).colorScheme.primary),
          const SizedBox(height: 12),
          Text(title, textAlign: TextAlign.center, style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: 8),
          Text(body, textAlign: TextAlign.center),
        ],
      ),
    ),
  );
}
