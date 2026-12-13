import "app_error.dart";

/// One place for action failures shown in the UI. Always returns Indonesian
/// text and never the raw transport exception.
String friendlyErrorMessage(
  Object error, {
  String fallback = "Tindakan belum dapat diselesaikan. Coba lagi.",
}) {
  if (error is! AppError) return fallback;
  return switch (error.code) {
    "FORBIDDEN" =>
      "Akun ini tidak memiliki izin untuk tindakan tersebut. Masuk lagi untuk memperbarui izin.",
    "UNAUTHENTICATED" => "Sesi CampusOS berakhir. Silakan masuk lagi.",
    "RATE_LIMITED" =>
      error.retryAfter == null
          ? error.message
          : "Terlalu banyak permintaan. Coba lagi dalam ${error.retryAfter!.inSeconds} detik.",
    _ => error.message,
  };
}
