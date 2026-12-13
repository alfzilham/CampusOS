import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";

import "../../../core/theme/campus_theme.dart";
import "../../../core/widgets/async_panel.dart";
import "../data/academic_records_repository.dart";
import "../domain/academic_records.dart";
import "academic_async.dart";

class FinanceScreen extends ConsumerWidget {
  const FinanceScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final value = ref.watch(financeProvider);
    final muted = Theme.of(context).extension<CampusColors>()!.muted;
    return Scaffold(
      appBar: AppBar(title: const Text("Keuangan")),
      body: academicAsync(
        value: value,
        onRetry: () => ref.invalidate(financeProvider),
        errorTitle: "Data keuangan belum dapat dimuat",
        builder: (finance) => ListView(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
          children: [
            Card(
              color: Theme.of(context).colorScheme.primaryContainer,
              child: ListTile(
                minVerticalPadding: 16,
                leading: const Icon(Icons.account_balance_wallet_outlined),
                title: Text(
                  formatIdr(finance.outstandingIdr),
                  style: Theme.of(context).textTheme.headlineSmall,
                ),
                subtitle: const Text("Total tagihan belum lunas (baca-saja)"),
              ),
            ),
            const SizedBox(height: 16),
            if (finance.records.isEmpty)
              const EmptyPanel(
                title: "Belum ada tagihan",
                body: "Tagihan kuliah yang tercatat akan muncul di sini.",
                icon: Icons.receipt_long_outlined,
              )
            else
              for (final record in finance.records) ...[
                _FinanceCard(record: record),
                const SizedBox(height: 8),
              ],
            const SizedBox(height: 8),
            Text(
              "CampusOS hanya menampilkan catatan. Pembayaran dilakukan melalui kanal resmi kampus.",
              textAlign: TextAlign.center,
              style: TextStyle(color: muted),
            ),
          ],
        ),
      ),
    );
  }
}

class _FinanceCard extends StatelessWidget {
  const _FinanceCard({required this.record});

  final FinanceRecord record;

  @override
  Widget build(BuildContext context) {
    final muted = Theme.of(context).extension<CampusColors>()!.muted;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    record.description,
                    style: Theme.of(context).textTheme.titleMedium,
                  ),
                ),
                _StatusChip(status: record.status),
              ],
            ),
            const SizedBox(height: 8),
            Text(
              formatIdr(record.amountIdr),
              style: Theme.of(context).textTheme.titleLarge?.copyWith(
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              [
                if (record.dueOn case final due?) "Jatuh tempo ${formatDateOnly(due)}",
                if (record.paidOn case final paid?) "Dibayar ${formatDateOnly(paid)}",
                if (record.reference case final reference?) "Ref $reference",
              ].join(" · "),
              style: TextStyle(color: muted),
            ),
          ],
        ),
      ),
    );
  }
}

class _StatusChip extends StatelessWidget {
  const _StatusChip({required this.status});

  final String status;

  @override
  Widget build(BuildContext context) {
    final label = switch (status) {
      "billed" => "Ditagih",
      "paid" => "Lunas",
      "overdue" => "Terlambat",
      "waived" => "Dibebaskan",
      _ => status,
    };
    return Chip(label: Text(label), visualDensity: VisualDensity.compact);
  }
}
