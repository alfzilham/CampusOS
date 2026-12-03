import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:go_router/go_router.dart";
import "package:intl/intl.dart";

import "../../../core/config/campus_datetime.dart";
import "../../../core/theme/campus_theme.dart";
import "../../../core/widgets/async_panel.dart";
import "../../auth/presentation/auth_controller.dart";
import "../../home/domain/campus_models.dart";
import "../data/classes_repository.dart";
import "../domain/campus_class.dart";

class ClassesScreen extends ConsumerStatefulWidget {
  const ClassesScreen({super.key});

  @override
  ConsumerState<ClassesScreen> createState() => _ClassesScreenState();
}

class _ClassesScreenState extends ConsumerState<ClassesScreen> {
  CampusClassKind _kind = CampusClassKind.academic;

  @override
  Widget build(BuildContext context) {
    final isDemo = ref.watch(authControllerProvider).isDemo;
    final provider = classCatalogProvider(false);
    return Scaffold(
      appBar: AppBar(title: const Text("Kelas")),
      body: _classData(
        context,
        ref.watch(provider),
        onRetry: () => ref.invalidate(provider),
        builder: (classes) {
          final active = classes.where((course) => !course.archived).toList();
          final rows = isDemo ? active.where((course) => course.kind == _kind).toList() : active;
          final academicCount = active
              .where((course) => course.kind == CampusClassKind.academic)
              .length;
          final generalCount = active
              .where((course) => course.kind == CampusClassKind.general)
              .length;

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
              if (isDemo) ...[
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: SegmentedButton<CampusClassKind>(
                    segments: [
                      ButtonSegment(
                        value: CampusClassKind.academic,
                        label: Text("Akademik ($academicCount)"),
                      ),
                      ButtonSegment(
                        value: CampusClassKind.general,
                        label: Text("Umum ($generalCount)"),
                      ),
                    ],
                    selected: {_kind},
                    onSelectionChanged: (selection) => setState(() => _kind = selection.first),
                  ),
                ),
                const SizedBox(height: 16),
              ],
              if (rows.isEmpty)
                const EmptyPanel(
                  title: "Belum ada kelas",
                  body: "Kelas pada periode ini akan muncul setelah sumber data menyediakannya.",
                  icon: Icons.menu_book_outlined,
                )
              else
                ...rows.map(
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
        context,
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

class AttendanceScreen extends ConsumerWidget {
  const AttendanceScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    if (!ref.watch(authControllerProvider).isDemo) {
      return Scaffold(
        appBar: AppBar(title: const Text("Absensi")),
        body: const _ApiGapState(
          title: "Riwayat presensi belum tersedia",
          body: "API kehadiran belum tersedia untuk akun ini. Data simulasi hanya ditampilkan dalam mode demo.",
        ),
      );
    }
    final provider = classCatalogProvider(false);
    return Scaffold(
      appBar: AppBar(title: const Text("Absensi")),
      body: _classData(
        context,
        ref.watch(provider),
        onRetry: () => ref.invalidate(provider),
        builder: (classes) {
          final rows = classes
              .where((course) => !course.archived && course.attendance != null)
              .toList();
          return rows.isEmpty
              ? const EmptyPanel(
                  title: "Belum ada ringkasan absensi",
                  body: "Ringkasan kehadiran akan tampil setelah sumber kelas menyediakan datanya.",
                  icon: Icons.fact_check_outlined,
                )
              : ListView(
                  padding: const EdgeInsets.all(16),
                  children: [
                    Text(
                      "Ringkasan kehadiran per kelas.",
                      style: Theme.of(context).textTheme.bodyLarge,
                    ),
                    const SizedBox(height: 6),
                    Text(
                      "Semua status di mode demo adalah simulasi. Tidak ada presensi yang dikirim.",
                      style: TextStyle(color: Theme.of(context).extension<CampusColors>()!.muted),
                    ),
                    const SizedBox(height: 16),
                    ...rows.map(
                      (course) => Padding(
                        padding: const EdgeInsets.only(bottom: 12),
                        child: _ClassCard(course: course, attendanceOnly: true),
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
    final isDemo = ref.watch(authControllerProvider).isDemo;
    final provider = classDetailProvider(widget.classId);
    return Scaffold(
      appBar: AppBar(title: const Text("Detail kelas")),
      body: _detailData(
        context,
        ref.watch(provider),
        onRetry: () => ref.invalidate(provider),
        builder: (course) {
          final tasks = isDemo
              ? CampusTask.demo.where((task) => task.courseId == course.id).toList()
              : <CampusTask>[];

          return ListView(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
            children: [
              Text(
                "${course.code} · Kelas ${course.section}",
                style: Theme.of(context).textTheme.labelLarge,
              ),
              const SizedBox(height: 4),
              Text(course.title, style: Theme.of(context).textTheme.headlineSmall),
              const SizedBox(height: 4),
              Text(
                [
                  course.termLabel,
                  course.instructor,
                  course.method,
                ].whereType<String>().join(" · "),
                style: TextStyle(color: Theme.of(context).extension<CampusColors>()!.muted),
              ),
              if (course.archived) ...[
                const SizedBox(height: 12),
                const _NoticeCard(
                  title: "Kelas diarsipkan",
                  body: "Kelas ini hanya dapat dilihat. Ringkasan presensi tidak tersedia untuk kelas arsip.",
                  icon: Icons.archive_outlined,
                ),
              ],
              if (course.attendance case final attendance?) ...[
                const SizedBox(height: 16),
                _AttendanceSummary(course: course, summary: attendance),
                const SizedBox(height: 8),
                OutlinedButton.icon(
                  onPressed: () => context.push("/app/kelas/${course.id}/presensi"),
                  icon: const Icon(Icons.fact_check_outlined),
                  label: const Text("Lihat detail presensi"),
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
              if (_section == "Sesi")
                _SessionsList(course: course)
              else if (_section == "Asesmen")
                isDemo
                    ? _AssessmentsList(tasks: tasks)
                    : const _EmptySection(
                        title: "Tugas kelas belum tersedia",
                        body: "Data tugas dari API dibaca terpisah dan belum ditautkan dengan kelas ini.",
                      )
              else if (_section == "Peserta")
                isDemo
                    ? const _ParticipantsList()
                    : const _EmptySection(
                        title: "Daftar peserta belum tersedia",
                        body: "API kelas saat ini tidak menyertakan daftar peserta.",
                      )
              else if (_section == "Kelompok")
                const _EmptySection(
                  title: "Data kelompok belum tersedia",
                  body: "Prototipe tidak membuat data kelompok yang belum disediakan sumber kelas.",
                )
              else
                _ClassInfo(course: course),
            ],
          );
        },
      ),
    );
  }
}

class ClassAttendanceScreen extends ConsumerWidget {
  const ClassAttendanceScreen({super.key, required this.classId});

  final String classId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    if (!ref.watch(authControllerProvider).isDemo) {
      return Scaffold(
        appBar: AppBar(title: const Text("Detail presensi")),
        body: const _ApiGapState(
          title: "Riwayat presensi belum tersedia",
          body: "API kehadiran belum tersedia untuk akun ini. Data simulasi hanya ditampilkan dalam mode demo.",
        ),
      );
    }
    final provider = classDetailProvider(classId);
    return Scaffold(
      appBar: AppBar(title: const Text("Detail presensi")),
      body: _detailData(
        context,
        ref.watch(provider),
        onRetry: () => ref.invalidate(provider),
        builder: (course) {
          final summary = course.attendance;
          if (summary == null || course.sessions.isEmpty) {
            return const EmptyPanel(
              title: "Presensi tidak tersedia",
              body: "Sumber kelas demo ini tidak menyediakan riwayat kehadiran.",
              icon: Icons.fact_check_outlined,
            );
          }

          return ListView(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
            children: [
              Text(
                "${course.code} · ${course.title}",
                style: Theme.of(context).textTheme.titleLarge,
              ),
              const SizedBox(height: 6),
              Text(
                "Status kehadiran per pertemuan. Data ini hanya simulasi.",
                style: TextStyle(color: Theme.of(context).extension<CampusColors>()!.muted),
              ),
              const SizedBox(height: 16),
              _AttendanceSummary(course: course, summary: summary),
              const SizedBox(height: 20),
              Text("Pertemuan", style: Theme.of(context).textTheme.titleLarge),
              const SizedBox(height: 8),
              ...course.sessions.map(
                (session) => Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: _SessionCard(session: session),
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}

Widget _classData(
  BuildContext context,
  AsyncValue<List<CampusClass>> value, {
  required VoidCallback onRetry,
  required Widget Function(List<CampusClass>) builder,
}) => value.when(
  loading: () => const Center(child: CircularProgressIndicator(semanticsLabel: "Memuat kelas")),
  error: (error, stack) => AsyncPanel(
    title: "Data kelas belum dapat dimuat",
    body: "Periksa koneksi internet, lalu coba lagi.",
    onRetry: onRetry,
    offline: true,
  ),
  data: builder,
);

Widget _detailData(
  BuildContext context,
  AsyncValue<CampusClass> value, {
  required VoidCallback onRetry,
  required Widget Function(CampusClass) builder,
}) => value.when(
  loading: () => const Center(child: CircularProgressIndicator(semanticsLabel: "Memuat kelas")),
  error: (error, stack) => AsyncPanel(
    title: "Detail kelas belum dapat dimuat",
    body: "Periksa koneksi internet, lalu coba lagi.",
    onRetry: onRetry,
    offline: true,
  ),
  data: builder,
);

class _ApiGapState extends StatelessWidget {
  const _ApiGapState({
    this.title = "Kelas belum tersedia",
    this.body = "Sumber data kelas untuk akun ini belum tersedia. Data contoh hanya tampil dalam mode demo.",
  });

  final String title;
  final String body;

  @override
  Widget build(BuildContext context) => Center(
    child: Padding(
      padding: const EdgeInsets.all(28),
      child: _NoticeCard(title: title, body: body, icon: Icons.cloud_off_rounded),
    ),
  );
}

class _ClassCard extends StatelessWidget {
  const _ClassCard({required this.course, this.attendanceOnly = false});

  final CampusClass course;
  final bool attendanceOnly;

  @override
  Widget build(BuildContext context) {
    final muted = Theme.of(context).extension<CampusColors>()!.muted;
    final attendance = course.attendance;
    return Card(
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () => context.push(
          attendanceOnly ? "/app/kelas/${course.id}/presensi" : "/app/kelas/${course.id}",
        ),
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
              if (course.instructor case final instructor?)
                Text(instructor, style: TextStyle(color: muted)),
              if (course.method case final method?)
                Text(
                  "$method${course.room == null ? "" : " · ${course.room}"}",
                  style: TextStyle(color: muted),
                ),
              if (!attendanceOnly && attendance == null && course.events.isNotEmpty) ...[
                const SizedBox(height: 8),
                Text("${course.events.length} jadwal pertemuan", style: TextStyle(color: muted)),
              ],
              if (attendance != null) ...[
                const Divider(height: 24),
                Row(
                  children: [
                    Icon(Icons.fact_check_outlined, color: Theme.of(context).colorScheme.primary),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text("${attendance.present} dari ${attendance.held} sesi hadir"),
                    ),
                    const Icon(Icons.chevron_right),
                  ],
                ),
              ] else if (course.archived) ...[
                const Divider(height: 24),
                Text("Kelas diarsipkan · ${course.termLabel}", style: TextStyle(color: muted)),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

class _AttendanceSummary extends StatelessWidget {
  const _AttendanceSummary({required this.course, required this.summary});

  final CampusClass course;
  final CampusAttendance summary;

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;
    return Semantics(
      label:
          "Ringkasan kehadiran ${course.title}: ${summary.present} dari ${summary.held} sesi hadir. Data contoh.",
      child: Container(
        width: double.infinity,
        padding: const EdgeInsets.all(18),
        decoration: BoxDecoration(
          color: CampusTheme.forest,
          borderRadius: BorderRadius.circular(20),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Row(
              children: [
                Icon(Icons.fact_check_outlined, color: Colors.white),
                SizedBox(width: 8),
                Text("KEHADIRAN · DATA CONTOH", style: TextStyle(color: Colors.white)),
              ],
            ),
            const SizedBox(height: 8),
            Text(
              "${summary.present} dari ${summary.held} sesi",
              style: textTheme.headlineSmall?.copyWith(color: Colors.white),
            ),
            Text(
              "${summary.held} dari ${summary.total} pertemuan sudah dilaksanakan",
              style: const TextStyle(color: Color(0xFFDAE7DE)),
            ),
            const SizedBox(height: 14),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                _SummaryPill(label: "Hadir", count: summary.present),
                _SummaryPill(label: "Sakit", count: summary.sick),
                _SummaryPill(label: "Izin", count: summary.excused),
                _SummaryPill(label: "Alpa", count: summary.absent),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _SummaryPill extends StatelessWidget {
  const _SummaryPill({required this.label, required this.count});

  final String label;
  final int count;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
    decoration: BoxDecoration(
      color: Colors.white.withValues(alpha: 0.1),
      borderRadius: BorderRadius.circular(10),
    ),
    child: Text("$label  $count", style: const TextStyle(color: Colors.white)),
  );
}

class _SessionsList extends StatelessWidget {
  const _SessionsList({required this.course});

  final CampusClass course;

  @override
  Widget build(BuildContext context) {
    final sessions = course.sessions;
    if (sessions.isEmpty && course.events.isNotEmpty) {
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
    if (sessions.isEmpty) {
      return const _EmptySection(
        title: "Daftar sesi belum tersedia",
        body: "Sesi kelas akan muncul setelah jadwal pertemuan tersedia.",
      );
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          "Status kehadiran per sesi adalah simulasi.",
          style: TextStyle(color: Theme.of(context).extension<CampusColors>()!.muted),
        ),
        const SizedBox(height: 8),
        ...sessions.map(
          (session) => Padding(
            padding: const EdgeInsets.only(bottom: 8),
            child: _SessionCard(session: session),
          ),
        ),
      ],
    );
  }
}

class _SessionCard extends StatelessWidget {
  const _SessionCard({required this.session});

  final CampusAttendanceSession session;

  @override
  Widget build(BuildContext context) {
    final localDate = CampusDateTime.inJakarta(session.date);
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(session.topic, style: const TextStyle(fontWeight: FontWeight.w600)),
                  const SizedBox(height: 4),
                  Text(DateFormat("d MMMM y", "id_ID").format(localDate)),
                ],
              ),
            ),
            const SizedBox(width: 8),
            _AttendanceBadge(mark: session.mark),
          ],
        ),
      ),
    );
  }
}

class _AttendanceBadge extends StatelessWidget {
  const _AttendanceBadge({required this.mark});

  final AttendanceMark mark;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).extension<CampusColors>()!;
    final (label, foreground, background) = switch (mark) {
      AttendanceMark.present => ("Hadir", colors.statusDone, colors.statusDoneFill),
      AttendanceMark.sick => ("Sakit", colors.statusAssigned, colors.statusAssignedFill),
      AttendanceMark.excused => ("Izin", colors.statusAssigned, colors.statusAssignedFill),
      AttendanceMark.absent => ("Alpa", colors.statusMissing, colors.statusMissingFill),
      AttendanceMark.upcoming => ("Belum", colors.muted, colors.subtle),
    };
    return Semantics(
      label: "Status kehadiran: $label (data contoh)",
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
        decoration: BoxDecoration(color: background, borderRadius: BorderRadius.circular(24)),
        child: Text(
          label,
          style: TextStyle(color: foreground, fontWeight: FontWeight.w600),
        ),
      ),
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

class _AssessmentsList extends StatelessWidget {
  const _AssessmentsList({required this.tasks});

  final List<CampusTask> tasks;

  @override
  Widget build(BuildContext context) => tasks.isEmpty
      ? const _EmptySection(
          title: "Belum ada tugas untuk kelas ini",
          body: "Tugas dan kuis akan muncul di sini. Nilai tidak ditampilkan karena belum ada sumbernya.",
        )
      : Column(
          children: tasks
              .map(
                (task) => Card(
                  child: ListTile(
                    minTileHeight: 64,
                    leading: const Icon(Icons.assignment_outlined),
                    title: Text(task.title, maxLines: 2, overflow: TextOverflow.ellipsis),
                    subtitle: Text(task.category),
                    trailing: const Icon(Icons.chevron_right),
                    onTap: () => context.push("/app/tugas/${Uri.encodeComponent(task.id)}"),
                  ),
                ),
              )
              .toList(),
        );
}

class _ParticipantsList extends StatelessWidget {
  const _ParticipantsList();

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Text(
        "Daftar peserta (${CampusParticipant.demo.length})",
        style: Theme.of(context).textTheme.titleMedium,
      ),
      const SizedBox(height: 4),
      Text(
        "Nama dan NIM adalah data contoh.",
        style: TextStyle(color: Theme.of(context).extension<CampusColors>()!.muted),
      ),
      const SizedBox(height: 8),
      ...CampusParticipant.demo.map(
        (participant) => Card(
          child: ListTile(
            minTileHeight: 60,
            leading: const CircleAvatar(child: Icon(Icons.person_outline)),
            title: Text(participant.name),
            subtitle: Text("NIM ${participant.studentId} (demo)"),
          ),
        ),
      ),
    ],
  );
}

class _ClassInfo extends StatelessWidget {
  const _ClassInfo({required this.course});

  final CampusClass course;

  @override
  Widget build(BuildContext context) => Card(
    child: Padding(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text("Informasi kelas", style: Theme.of(context).textTheme.titleMedium),
          const SizedBox(height: 12),
          for (final row in <(String, String?)>[
            ("Kode", course.code),
            ("Kelas", course.section),
            ("Periode", course.termLabel),
            ("SKS", "${course.credits}"),
            ("Dosen", course.instructor),
            ("Metode", course.method),
            ("Ruang", course.room),
            ("Sumber", course.source),
          ])
            if (row.$2 != null)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 4),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    SizedBox(
                      width: 76,
                      child: Text(
                        row.$1,
                        style: TextStyle(color: Theme.of(context).extension<CampusColors>()!.muted),
                      ),
                    ),
                    Expanded(child: Text(row.$2!)),
                  ],
                ),
              ),
          const SizedBox(height: 8),
          const _EmptySection(
            title: "Detail tambahan belum tersedia",
            body: "Prototipe hanya menampilkan informasi yang tersedia pada data contoh.",
          ),
        ],
      ),
    ),
  );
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
