import "package:campusos/core/errors/app_error.dart";
import "package:campusos/core/errors/error_messages.dart";
import "package:flutter_test/flutter_test.dart";

void main() {
  test("rate limiting mentions the retry delay when known", () {
    expect(
      friendlyErrorMessage(
        const AppError(
          "Terlalu banyak permintaan.",
          code: "RATE_LIMITED",
          retryAfter: Duration(seconds: 30),
        ),
      ),
      "Terlalu banyak permintaan. Coba lagi dalam 30 detik.",
    );
  });

  test("a missing scope points to signing in again", () {
    expect(
      friendlyErrorMessage(const AppError("Tidak diizinkan.", code: "FORBIDDEN")),
      contains("Masuk lagi"),
    );
  });

  test("an expired session asks for a new sign-in", () {
    expect(
      friendlyErrorMessage(const AppError("Sesi berakhir.", code: "UNAUTHENTICATED")),
      "Sesi CampusOS berakhir. Silakan masuk lagi.",
    );
  });

  test("unknown errors fall back to Indonesian text", () {
    expect(
      friendlyErrorMessage(Exception("boom")),
      "Tindakan belum dapat diselesaikan. Coba lagi.",
    );
  });
}
