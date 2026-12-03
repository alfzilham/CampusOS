import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:go_router/go_router.dart";
import "package:intl/intl.dart";

import "../../../core/config/campus_datetime.dart";
import "../../../core/theme/campus_theme.dart";
import "../../../core/widgets/async_panel.dart";
import "../../home/domain/campus_models.dart";
import "../data/tasks_repository.dart";
import "../domain/task_page.dart";

class TasksScreen extends ConsumerStatefulWidget {
  const TasksScreen({super.key});

  @override
  ConsumerState<TasksScreen> createState() => _TasksScreenState();
}

class _TasksScreenState extends ConsumerState<TasksScreen> {
  int _page = 1;
  String? _status;

  @override
  Widget build(BuildContext context) {
    final query = TaskQuery(page: _page, status: _status);
    final state = ref.watch(taskPageProvider(query));
    return Scaffold(
      appBar: AppBar(title: const Text("Tugas")),
      body: state.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, _) => AsyncPanel(
          title: "Tugas belum dapat dimuat",
          body: _errorMessage(error),
          offline: true,
          onRetry: () => ref.invalidate(taskPageProvider(query)),
        ),
        data: (data) => _TaskList(
          data: data,
          status: _status,
          onStatus: (value) => setState(() {
            _status = value;
            _page = 1;
          }),
          onPage: (page) => setState(() => _page = page),
          onRefresh: () async => ref.invalidate(taskPageProvider(query)),
        ),
      ),
    );
  }

  String _errorMessage(Object error) {
    final message = error.toString();
    if (message.contains("SocketException") || message.contains("connection error")) {
      return "Periksa koneksi internet atau pastikan server sedang berjalan.";
    }
    return message;
  }
}

class _TaskList extends StatelessWidget {
  const _TaskList({
    required this.data,
    required this.status,
    required this.onStatus,
    required this.onPage,
    required this.onRefresh,
  });

  final TaskPage data;
  final String? status;
  final ValueChanged<String?> onStatus;
  final ValueChanged<int> onPage;
  final Future<void> Function() onRefresh;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).extension<CampusColors>()!;
    return RefreshIndicator(
      onRefresh: onRefresh,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
        children: [
          Text("Daftar tugas", style: Theme.of(context).textTheme.headlineSmall),
          const SizedBox(height: 4),
          Text("Pantau instruksi dan tenggat dari kelasmu.", style: TextStyle(color: colors.muted)),
          const SizedBox(height: 16),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: [
                _FilterChip(label: "Semua", selected: status == null, onTap: () => onStatus(null)),
                const SizedBox(width: 8),
                _FilterChip(
                  label: "Belum dikumpulkan",
                  selected: status == "not-submitted",
                  onTap: () => onStatus("not-submitted"),
                ),
                const SizedBox(width: 8),
                _FilterChip(
                  label: "Ditugaskan",
                  selected: status == "assigned",
                  onTap: () => onStatus("assigned"),
                ),
                const SizedBox(width: 8),
                _FilterChip(
                  label: "Selesai",
                  selected: status == "done",
                  onTap: () => onStatus("done"),
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),
          if (data.tasks.isEmpty)
            const EmptyPanel(
              title: "Belum ada tugas",
              body: "Tugas dengan status ini akan tampil di sini.",
              icon: Icons.assignment_turned_in_outlined,
            )
          else
            ...data.tasks.map(
              (task) => Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: _TaskCard(task: task),
              ),
            ),
          if (data.pagination.total > 0) ...[
            const SizedBox(height: 8),
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                IconButton.filledTonal(
                  tooltip: "Halaman sebelumnya",
                  onPressed: data.pagination.page > 1
                      ? () => onPage(data.pagination.page - 1)
                      : null,
                  icon: const Icon(Icons.chevron_left_rounded),
                ),
                const SizedBox(width: 12),
                Text("${data.pagination.page} / ${data.pagination.totalPages}"),
                const SizedBox(width: 12),
                IconButton.filledTonal(
                  tooltip: "Halaman selanjutnya",
                  onPressed: data.pagination.page < data.pagination.totalPages
                      ? () => onPage(data.pagination.page + 1)
                      : null,
                  icon: const Icon(Icons.chevron_right_rounded),
                ),
              ],
            ),
            const SizedBox(height: 8),
            Center(
              child: Text("${data.pagination.total} tugas", style: TextStyle(color: colors.muted)),
            ),
          ],
        ],
      ),
    );
  }
}

class _FilterChip extends StatelessWidget {
  const _FilterChip({required this.label, required this.selected, required this.onTap});

  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Semantics(
    button: true,
    selected: selected,
    label: "Filter $label",
    child: FilterChip(label: Text(label), selected: selected, onSelected: (_) => onTap()),
  );
}

class _TaskCard extends StatelessWidget {
  const _TaskCard({required this.task});

  final CampusTask task;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).extension<CampusColors>()!;
    final due = task.dueAt == null
        ? "Tanpa tenggat"
        : "Tenggat ${DateFormat("d MMM, HH:mm", "id_ID").format(CampusDateTime.inJakarta(task.dueAt!))}";
    return Card(
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: () => context.push("/app/tugas/${Uri.encodeComponent(task.id)}"),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text(task.category, style: TextStyle(color: colors.muted)),
                  ),
                  _StatusBadge(status: task.status),
                ],
              ),
              const SizedBox(height: 10),
              Text(
                task.title,
                style: Theme.of(context).textTheme.titleMedium
                    ?.copyWith(fontWeight: FontWeight.w700),
              ),
              const SizedBox(height: 8),
              Row(
                children: [
                  Icon(Icons.schedule_rounded, size: 18, color: colors.muted),
                  const SizedBox(width: 6),
                  Expanded(
                    child: Text(due, style: TextStyle(color: colors.muted)),
                  ),
                  const Icon(Icons.chevron_right_rounded),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class TaskDetailScreen extends ConsumerWidget {
  const TaskDetailScreen({super.key, required this.taskId});

  final String taskId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(taskDetailProvider(taskId));
    return Scaffold(
      appBar: AppBar(title: const Text("Detail tugas")),
      body: state.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (error, _) => AsyncPanel(
          title: "Detail tugas belum tersedia",
          body: error.toString().contains("SocketException")
              ? "Periksa koneksi internet atau coba lagi saat server tersedia."
              : error.toString(),
          offline: true,
          onRetry: () => ref.invalidate(taskDetailProvider(taskId)),
        ),
        data: (task) => _TaskDetail(task: task),
      ),
    );
  }
}

class _TaskDetail extends StatelessWidget {
  const _TaskDetail({required this.task});

  final CampusTask task;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).extension<CampusColors>()!;
    final dateFormat = DateFormat("EEEE, d MMMM y, HH:mm", "id_ID");
    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 8, 20, 32),
      children: [
        _StatusBadge(status: task.status),
        const SizedBox(height: 12),
        Text(
          task.title,
          style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w700),
        ),
        const SizedBox(height: 8),
        Text(task.category, style: TextStyle(color: colors.muted)),
        const SizedBox(height: 24),
        Card(
          child: Column(
            children: [
              _DetailRow(
                label: "Diberikan",
                value: dateFormat.format(CampusDateTime.inJakarta(task.postedAt)),
                icon: Icons.event_available_outlined,
              ),
              const Divider(indent: 56),
              _DetailRow(
                label: "Tenggat",
                value: task.dueAt == null
                    ? "Tidak ditentukan"
                    : dateFormat.format(CampusDateTime.inJakarta(task.dueAt!)),
                icon: Icons.schedule_rounded,
              ),
              const Divider(indent: 56),
              _DetailRow(
                label: "Nilai maksimum",
                value: task.points == null ? "Tidak ditentukan" : "${task.points} poin",
                icon: Icons.grade_outlined,
              ),
              const Divider(indent: 56),
              _DetailRow(
                label: "Keterlambatan",
                value: task.allowLate ? "Diperbolehkan" : "Tidak diperbolehkan",
                icon: Icons.more_time_rounded,
              ),
            ],
          ),
        ),
        const SizedBox(height: 24),
        Text("Instruksi", style: Theme.of(context).textTheme.titleLarge),
        const SizedBox(height: 8),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: SelectableText(
              task.instructions.isEmpty ? "Belum ada instruksi." : task.instructions,
            ),
          ),
        ),
        const SizedBox(height: 24),
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(color: colors.subtle, borderRadius: BorderRadius.circular(16)),
          child: const Text(
            "Pengumpulan tugas belum tersedia di aplikasi. Tampilan ini hanya membaca data tugas.",
          ),
        ),
      ],
    );
  }
}

class _DetailRow extends StatelessWidget {
  const _DetailRow({required this.label, required this.value, required this.icon});

  final String label;
  final String value;
  final IconData icon;

  @override
  Widget build(BuildContext context) => ListTile(
    minTileHeight: 64,
    leading: Icon(icon),
    title: Text(label),
    subtitle: Text(value),
  );
}

class _StatusBadge extends StatelessWidget {
  const _StatusBadge({required this.status});

  final String status;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).extension<CampusColors>()!;
    final (label, color, background) = switch (status) {
      "done" => ("Selesai", colors.statusDone, colors.statusDoneFill),
      "assigned" => ("Ditugaskan", colors.statusAssigned, colors.statusAssignedFill),
      "not-submitted" => ("Belum dikumpulkan", colors.statusMissing, colors.statusMissingFill),
      _ => ("Status tidak dikenal", colors.muted, colors.subtle),
    };
    return Semantics(
      label: "Status: $label",
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
        decoration: BoxDecoration(
          color: background,
          borderRadius: BorderRadius.circular(99),
        ),
        child: Text(
          label,
          style: TextStyle(color: color, fontWeight: FontWeight.w600, fontSize: 12),
        ),
      ),
    );
  }
}
