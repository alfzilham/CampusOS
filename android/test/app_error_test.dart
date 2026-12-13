import "package:dio/dio.dart";
import "package:flutter_test/flutter_test.dart";

import "package:campusos/core/errors/app_error.dart";

DioException _dio(
  int? status, {
  Object? data,
  Map<String, List<String>>? headers,
  DioExceptionType type = DioExceptionType.badResponse,
}) {
  final options = RequestOptions(path: "/api/v1/me");
  return DioException(
    requestOptions: options,
    type: type,
    response: status == null
        ? null
        : Response<Object?>(
            requestOptions: options,
            statusCode: status,
            data: data,
            headers: headers == null ? null : Headers.fromMap(headers),
          ),
  );
}

Map<String, Object?> _envelope(String code, String message) => {
  "error": {"code": code, "message": message},
  "meta": {"requestId": "00000000-0000-0000-0000-000000000000"},
};

void main() {
  test("rate limiting keeps the RATE_LIMITED code and Retry-After", () {
    final error = AppError.fromDio(
      _dio(
        429,
        data: _envelope("RATE_LIMITED", "Too many requests"),
        headers: {
          "retry-after": ["30"],
        },
      ),
    );

    expect(error.code, "RATE_LIMITED");
    expect(error.retryAfter, const Duration(seconds: 30));
    expect(error.message, contains("Terlalu banyak permintaan"));
    expect(error.toString(), error.message);
  });

  test("rate limiting without Retry-After still maps to RATE_LIMITED", () {
    final error = AppError.fromDio(_dio(429));

    expect(error.code, "RATE_LIMITED");
    expect(error.retryAfter, isNull);
  });

  test("an expired session maps to UNAUTHENTICATED", () {
    final error = AppError.fromDio(_dio(401, data: _envelope("UNAUTHENTICATED", "No session")));

    expect(error.code, "UNAUTHENTICATED");
    expect(error.message, contains("Sesi CampusOS berakhir"));
  });

  test("a missing scope maps to a readable Indonesian message", () {
    final error = AppError.fromDio(_dio(403, data: _envelope("FORBIDDEN", "Insufficient scope")));

    expect(error.code, "FORBIDDEN");
    expect(error.message, contains("tidak memiliki izin"));
  });

  test("not found is owner-safe and does not echo server details", () {
    final error = AppError.fromDio(_dio(404, data: _envelope("NOT_FOUND", "Task not found")));

    expect(error.code, "NOT_FOUND");
    expect(error.message, contains("tidak ditemukan"));
  });

  test("a server failure is retryable and hides internals", () {
    final error = AppError.fromDio(
      _dio(500, data: _envelope("INTERNAL_ERROR", "Stack trace: secret")),
    );

    expect(error.code, "INTERNAL_ERROR");
    expect(error.message, contains("Server CampusOS"));
    expect(error.message, isNot(contains("secret")));
  });

  test("invalid requests keep the server validation message", () {
    final error = AppError.fromDio(
      _dio(400, data: _envelope("INVALID_REQUEST", "limit must be at most 100")),
    );

    expect(error.code, "INVALID_REQUEST");
    expect(error.message, "limit must be at most 100");
  });

  test("connection failures map to an offline message", () {
    final error = AppError.fromDio(
      _dio(null, type: DioExceptionType.connectionError),
    );

    expect(error.code, "OFFLINE");
    expect(error.message, contains("koneksi internet"));
  });
}
