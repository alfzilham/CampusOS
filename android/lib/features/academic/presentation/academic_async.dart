import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:intl/intl.dart";

import "../../../core/errors/app_error.dart";
import "../../../core/widgets/async_panel.dart";

/// Renders one API-backed academic section with loading, empty, error,
/// offline and rate-limited states.
Widget academicAsync<T>({
  required AsyncValue<T> value,
  required VoidCallback onRetry,
  required Widget Function(T data) builder,
  required String errorTitle,
  bool Function(T data)? isEmpty,
  Widget? empty,
  Widget? notFound,
}) => value.when(
  loading: () => const Center(
    child: CircularProgressIndicator(semanticsLabel: "Memuat data akademik"),
  ),
  error: (error, _) {
    final appError = error is AppError ? error : null;
    if (appError?.code == "NOT_FOUND" && notFound != null) return notFound;
    return AsyncPanel(
      title: errorTitle,
      body: appError?.message ?? "Periksa koneksi internet, lalu coba lagi.",
      offline: appError == null || appError.code == "OFFLINE",
      rateLimited: appError?.code == "RATE_LIMITED",
      onRetry: onRetry,
    );
  },
  data: (data) => isEmpty?.call(data) ?? false
      ? empty ?? const EmptyPanel(title: "Belum ada data", body: "Data akan muncul di sini.")
      : builder(data),
);

String formatIdr(int amount) => NumberFormat.currency(
  locale: "id_ID",
  symbol: "Rp",
  decimalDigits: 0,
).format(amount);

String formatDateOnly(String value) {
  final parsed = DateTime.tryParse(value);
  return parsed == null ? value : DateFormat("d MMMM y", "id_ID").format(parsed);
}

String formatDateTime(DateTime value) =>
    DateFormat("d MMMM y, HH:mm", "id_ID").format(value.toLocal());
