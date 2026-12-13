import "package:dio/dio.dart";

class AppError implements Exception {
  const AppError(this.message, {this.code, this.retryAfter});

  final String message;
  final String? code;
  final Duration? retryAfter;

  /// Maps a transport failure to a message the UI can show. The server error
  /// code is kept when the response carries the CampusOS error envelope.
  factory AppError.fromDio(DioException error) {
    final response = error.response;
    final status = response?.statusCode;
    final server = _ServerError.from(response?.data);
    final retryAfter = _parseRetryAfter(response?.headers.value("retry-after"));

    switch (status) {
      case 400:
        return AppError(
          server.message ?? "Permintaan tidak valid.",
          code: server.code ?? "INVALID_REQUEST",
        );
      case 401:
        return const AppError(
          "Sesi CampusOS berakhir. Silakan masuk lagi.",
          code: "UNAUTHENTICATED",
        );
      case 403:
        return AppError(
          "Akun ini tidak memiliki izin untuk tindakan tersebut.",
          code: server.code ?? "FORBIDDEN",
        );
      case 404:
        return AppError(
          "Data yang diminta tidak ditemukan.",
          code: server.code ?? "NOT_FOUND",
        );
      case 409:
        return AppError(
          server.message ?? "Tindakan ini bertentangan dengan data terbaru.",
          code: server.code ?? "CONFLICT",
        );
      case 429:
        return AppError(
          "Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.",
          code: "RATE_LIMITED",
          retryAfter: retryAfter,
        );
    }

    if (status != null && status >= 500) {
      return AppError(
        "Server CampusOS sedang bermasalah. Coba lagi nanti.",
        code: server.code ?? "SERVICE_UNAVAILABLE",
      );
    }
    if (server.message != null) return AppError(server.message!, code: server.code);

    return switch (error.type) {
      DioExceptionType.connectionError ||
      DioExceptionType.connectionTimeout ||
      DioExceptionType.receiveTimeout ||
      DioExceptionType.sendTimeout => const AppError(
        "Tidak dapat terhubung ke CampusOS. Periksa koneksi internet.",
        code: "OFFLINE",
      ),
      _ => const AppError("Permintaan gagal. Coba lagi."),
    };
  }

  static Duration? _parseRetryAfter(String? value) {
    if (value == null) return null;
    final seconds = int.tryParse(value.trim());
    if (seconds != null && seconds >= 0) return Duration(seconds: seconds);
    final date = DateTime.tryParse(value);
    if (date == null) return null;
    final wait = date.difference(DateTime.now());
    return wait.isNegative ? Duration.zero : wait;
  }

  @override
  String toString() => message;
}

class _ServerError {
  const _ServerError(this.code, this.message);

  final String? code;
  final String? message;

  factory _ServerError.from(Object? payload) {
    if (payload is! Map) return const _ServerError(null, null);
    final error = payload["error"];
    if (error is! Map) return const _ServerError(null, null);
    final code = error["code"];
    final message = error["message"];
    return _ServerError(
      code is String ? code : null,
      message is String && message.isNotEmpty ? message : null,
    );
  }
}
