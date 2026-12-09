import "package:flutter/foundation.dart";

/// Build-time configuration supplied through `--dart-define`.
///
/// Release builds must define `PROD_API_BASE_URL` (HTTPS) and `OAUTH_CLIENT_ID`.
/// The older names `API_BASE_URL` and `CAMPUSOS_OAUTH_CLIENT_ID` still work for
/// development. Release builds never fall back to the emulator URL and never
/// enable demo mode; [validate] reports why a build is not release-ready.
class AppConfig {
  const AppConfig._();

  static const _prodApiBaseUrl = String.fromEnvironment("PROD_API_BASE_URL");
  static const _devApiBaseUrl = String.fromEnvironment("API_BASE_URL");
  static const _prodClientId = String.fromEnvironment("OAUTH_CLIENT_ID");
  static const _devClientId = String.fromEnvironment("CAMPUSOS_OAUTH_CLIENT_ID");
  static const _emulatorApiBaseUrl = "http://10.0.2.2:3000";

  static const apiBaseUrl = _prodApiBaseUrl != ""
      ? _prodApiBaseUrl
      : _devApiBaseUrl != ""
      ? _devApiBaseUrl
      : kReleaseMode
      ? ""
      : _emulatorApiBaseUrl;
  static const oauthClientId = _prodClientId != "" ? _prodClientId : _devClientId;
  static const demoMode = bool.fromEnvironment("CAMPUSOS_DEMO_MODE", defaultValue: false);
  static const redirectUri = "com.campusos.app:/oauth2redirect";
  static const discoveryUrl = "$apiBaseUrl/api/v1/auth/.well-known/openid-configuration";
  static const resource = "$apiBaseUrl/api/v1";

  /// Problems that make the current configuration unsafe for a release build.
  /// Empty means the configuration is acceptable. Messages never include values.
  static List<String> validate({
    bool release = kReleaseMode,
    String baseUrl = apiBaseUrl,
    String clientId = oauthClientId,
    bool demo = demoMode,
  }) {
    if (!release) return const [];
    final problems = <String>[];
    if (baseUrl.isEmpty) {
      problems.add("PROD_API_BASE_URL belum diatur.");
    } else if (!_isProductionHttpsUrl(baseUrl)) {
      problems.add(
        "PROD_API_BASE_URL harus berupa alamat HTTPS publik, bukan localhost atau emulator.",
      );
    }
    if (clientId.isEmpty) problems.add("OAUTH_CLIENT_ID belum diatur.");
    if (demo) problems.add("Mode demo tidak boleh aktif pada build rilis.");
    return problems;
  }

  static bool _isProductionHttpsUrl(String value) {
    final uri = Uri.tryParse(value);
    if (uri == null || uri.scheme != "https" || !uri.hasAuthority || uri.host.isEmpty) return false;
    if (uri.hasQuery || uri.hasFragment || uri.userInfo.isNotEmpty) return false;
    final host = uri.host.toLowerCase();
    const blocked = {"localhost", "127.0.0.1", "0.0.0.0", "10.0.2.2", "::1"};
    final local = blocked.contains(host) || host.endsWith(".localhost") || host.endsWith(".local");
    if (local) return false;
    if (RegExp(r"^(10|127)\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\.").hasMatch(host)) return false;
    return host.contains(".");
  }
}
