import "package:dio/dio.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";

import "../../../core/config/app_config.dart";

/// Non-secret sign-in configuration from GET /api/v1/public-config.
class PublicConfig {
  const PublicConfig({
    required this.signupEnabled,
    required this.allowedEmailDomains,
    this.turnstileSiteKey,
  });

  final bool signupEnabled;
  final List<String> allowedEmailDomains;
  final String? turnstileSiteKey;

  factory PublicConfig.fromEnvelope(Object? payload) {
    if (payload is! Map) throw const FormatException("Public config envelope is invalid.");
    final data = payload["data"];
    if (data is! Map) throw const FormatException("Public config data is missing.");
    final signupEnabled = data["signupEnabled"];
    final domains = data["allowedEmailDomains"];
    final turnstile = data["turnstileSiteKey"];
    if (signupEnabled is! bool || domains is! List || (turnstile != null && turnstile is! String)) {
      throw const FormatException("Public config fields are invalid.");
    }
    return PublicConfig(
      signupEnabled: signupEnabled,
      allowedEmailDomains: domains.whereType<String>().toList(growable: false),
      turnstileSiteKey: turnstile as String?,
    );
  }
}

final publicConfigProvider = FutureProvider<PublicConfig>((ref) async {
  final dio = Dio(
    BaseOptions(
      baseUrl: "${AppConfig.apiBaseUrl}/api/v1",
      connectTimeout: const Duration(seconds: 10),
      receiveTimeout: const Duration(seconds: 10),
      headers: const {"Accept": "application/json"},
    ),
  );
  final response = await dio.get<Object?>("/public-config");
  return PublicConfig.fromEnvelope(response.data);
});
