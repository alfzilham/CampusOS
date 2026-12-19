import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";

import "../../../core/errors/error_messages.dart";
import "../../../core/theme/campus_theme.dart";
import "../../../core/widgets/async_panel.dart";
import "../../auth/presentation/auth_controller.dart";
import "../data/academic_records_repository.dart";
import "../domain/academic_records.dart";
import "academic_async.dart";

class AttendanceScreen extends ConsumerStatefulWidget {
  const AttendanceScreen({super.key});

  @override
  ConsumerState<AttendanceScreen> createState() => _AttendanceScreenState();
}

class _AttendanceScreenState extends ConsumerState<AttendanceScreen> {
  final _tokenController = TextEditingController();
  String? _token;
  String? _parseMessage;
  String? _resultMessage;
  bool _submitting = false;

  @override
  void dispose() {
    _tokenController.dispose();
    super.dispose();
  }

  void _parse(String raw) {
    final token = attendanceTokenFrom(raw);
    setState(() {
      _token = token;
      _resultMessage = null;
      _parseMessage = token == null
          ? "Tautan atau token QR tidak dikenali."
          : "Tautan QR dikenali.";
    });
  }

  Future<void> _submit() async {
    final token = _token;
    if (token == null || _submitting) return;
    setState(() {
      _submitting = true;
      _resultMessage = null;
    });
    try {
      final result = await ref.read(attendanceCheckInProvider).submit(token);
      if (!mounted) return;
      setState(() {
        _resultMessage = result.alreadyChecked
            ? "Kehadiran Anda sudah tercatat sebelumnya."
            : "Check-in berhasil. Kehadiran tercatat pada ${result.markedAt.toLocal()}.";
        _tokenController.clear();
        _token = null;
        _parseMessage = null;
      });
      ref.invalidate(attendanceSummaryProvider);
    } catch (error) {
      if (!mounted) return;
      setState(() => _resultMessage = friendlyErrorMessage(error));
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final value = ref.watch(attendanceSummaryProvider);
    final canWrite = canWriteAcademic(ref.watch(authControllerProvider));
    final muted = Theme.of(context).extension<CampusColors>()!.muted;
    return Scaffold(
      appBar: AppBar(title: const Text("Absensi")),
      body: academicAsync(
        value: value,
        onRetry: () => ref.invalidate(attendanceSummaryProvider),
        errorTitle: "Ringkasan presensi belum dapat dimuat",
        builder: (items) => ListView(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
          children: [
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text("Check-in QR", style: Theme.of(context).textTheme.titleMedium),
                    const SizedBox(height: 6),
                    Text(
                      "Tempel tautan QR dari layar kelas (atau token yang sudah terlihat).",
                      style: TextStyle(color: muted),
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      controller: _tokenController,
                      onChanged: _parse,
                      decoration: const InputDecoration(
                        labelText: "Tautan atau token QR",
                        prefixIcon: Icon(Icons.qr_code_2),
                        border: OutlineInputBorder(),
                      ),
                    ),
                    if (_parseMessage != null) ...[
                      const SizedBox(height: 8),
                      Text(_parseMessage!, style: TextStyle(color: muted)),
                    ],
                    if (_resultMessage != null) ...[
                      const SizedBox(height: 8),
                      Semantics(
                        liveRegion: true,
                        child: Text(_resultMessage!),
                      ),
                    ],
                    const SizedBox(height: 12),
                    SizedBox(
                      width: double.infinity,
                      child: FilledButton.icon(
                        onPressed: canWrite && _token != null && !_submitting ? _submit : null,
                        icon: _submitting
                            ? const SizedBox.square(
                                dimension: 18,
                                child: CircularProgressIndicator(strokeWidth: 2),
                              )
                            : const Icon(Icons.login_rounded),
                        label: Text(
                          _submitting
                              ? "Mengirim…"
                              : canWrite
                              ? "Check-in"
                              : "Check-in belum aktif",
                        ),
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      canWrite
                          ? "Kehadiran hanya tercatat jika sesi kelas sedang dibuka oleh dosen."
                          : "Masuk lagi untuk memperbarui izin tindakan akademik (academic:write).",
                      style: TextStyle(color: muted),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 16),
            if (items.isEmpty)
              const EmptyPanel(
                title: "Belum ada ringkasan presensi",
                body: "Kehadiran per kelas akan muncul setelah kelas berjalan.",
                icon: Icons.fact_check_outlined,
              )
            else
              for (final summary in items) ...[
                _SummaryCard(summary: summary),
                const SizedBox(height: 8),
              ],
          ],
        ),
      ),
    );
  }
}

class _SummaryCard extends StatelessWidget {
  const _SummaryCard({required this.summary});

  final AttendanceSummary summary;

  @override
  Widget build(BuildContext context) {
    final muted = Theme.of(context).extension<CampusColors>()!.muted;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              "${summary.offeringCode} · ${summary.offeringTitle}",
              style: Theme.of(context).textTheme.titleMedium,
            ),
            const SizedBox(height: 6),
            Text(
              summary.percentage == null
                  ? "${summary.sessionsHeld} pertemuan"
                  : "${summary.percentage!.toStringAsFixed(1)}% hadir · ${summary.sessionsHeld} pertemuan",
              style: TextStyle(color: muted),
            ),
            const SizedBox(height: 8),
            Wrap(
              spacing: 6,
              runSpacing: 6,
              children: [
                Chip(label: Text("Hadir ${summary.present}"), visualDensity: VisualDensity.compact),
                Chip(
                  label: Text("Izin ${summary.permitted}"),
                  visualDensity: VisualDensity.compact,
                ),
                Chip(label: Text("Sakit ${summary.sick}"), visualDensity: VisualDensity.compact),
                Chip(label: Text("Alpa ${summary.absent}"), visualDensity: VisualDensity.compact),
              ],
            ),
            if (summary.records.isNotEmpty) ...[
              const Divider(height: 20),
              for (final record in summary.records)
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 2),
                  child: Row(
                    children: [
                      Expanded(child: Text("Pertemuan ${record.meetingNumber}")),
                      Text(
                        "${_statusLabel(record.status)} · ${formatDateOnly(record.date)}",
                        style: TextStyle(color: muted),
                      ),
                    ],
                  ),
                ),
            ],
          ],
        ),
      ),
    );
  }
}

String _statusLabel(String status) => switch (status) {
  "present" => "Hadir",
  "permitted" => "Izin",
  "sick" => "Sakit",
  "absent" => "Alpa",
  _ => status,
};
