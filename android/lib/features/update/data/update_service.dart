import "package:dio/dio.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:package_info_plus/package_info_plus.dart";

import "../../../core/config/app_config.dart";

/// Release metadata published at `/downloads/android.json` (see
/// `src/lib/android-release.ts` for the server-side schema).
class AndroidRelease {
  const AndroidRelease({
    required this.version,
    required this.build,
    required this.minSupportedBuild,
    required this.url,
    required this.sizeBytes,
    required this.sha256,
    required this.notes,
  });

  final String version;
  final int build;
  final int minSupportedBuild;
  final Uri? url;
  final int? sizeBytes;
  final String? sha256;
  final List<String> notes;

  /// Returns null when the payload is not usable. A published build needs an
  /// HTTPS download URL on the CampusOS host; anything else is treated as "no update".
  static AndroidRelease? tryParse(Object? json, {String? trustedHost}) {
    if (json is! Map) return null;
    final version = json["version"];
    final build = json["build"];
    final minSupported = json["minSupportedBuild"];
    if (version is! String || build is! int || minSupported is! int) return null;
    Uri? url;
    final rawUrl = json["url"];
    if (rawUrl is String) {
      final parsed = Uri.tryParse(rawUrl);
      if (parsed == null || parsed.scheme != "https" || parsed.host.isEmpty) return null;
      final isGitHub = parsed.host == "github.com";
      if (!isGitHub && trustedHost != null && parsed.host != trustedHost) return null;
      url = parsed;
    }
    final notes = json["notes"];
    return AndroidRelease(
      version: version,
      build: build,
      minSupportedBuild: minSupported,
      url: url,
      sizeBytes: json["sizeBytes"] is int ? json["sizeBytes"] as int : null,
      sha256: json["sha256"] is String ? json["sha256"] as String : null,
      notes: notes is List ? notes.whereType<String>().toList() : const [],
    );
  }
}

enum UpdateStatus { upToDate, available, required, unavailable }

class UpdateResult {
  const UpdateResult(this.status, {this.release});

  final UpdateStatus status;
  final AndroidRelease? release;
}

/// Pure decision: what should the user see for [currentBuild]?
UpdateResult decideUpdate(AndroidRelease? release, int currentBuild) {
  if (release == null || release.url == null) return const UpdateResult(UpdateStatus.unavailable);
  if (currentBuild < release.minSupportedBuild) {
    return UpdateResult(UpdateStatus.required, release: release);
  }
  if (currentBuild < release.build) return UpdateResult(UpdateStatus.available, release: release);
  return UpdateResult(UpdateStatus.upToDate, release: release);
}

class UpdateService {
  UpdateService({Dio? dio, Future<int> Function()? currentBuild, String? baseUrl})
    : _dio =
          dio ??
          Dio(
            BaseOptions(
              connectTimeout: const Duration(seconds: 10),
              receiveTimeout: const Duration(seconds: 10),
            ),
          ),
      _currentBuild = currentBuild ?? _packageBuild,
      _baseUrl = baseUrl ?? AppConfig.apiBaseUrl;

  final Dio _dio;
  final Future<int> Function() _currentBuild;
  final String _baseUrl;

  static Future<int> _packageBuild() async {
    final info = await PackageInfo.fromPlatform();
    return int.tryParse(info.buildNumber) ?? 0;
  }

  /// Network and parse failures return [UpdateStatus.unavailable]; callers must
  /// not present that as "up to date".
  Future<UpdateResult> check() async {
    try {
      final response = await _dio.get<Object?>("$_baseUrl/downloads/android.json");
      final release = AndroidRelease.tryParse(
        response.data,
        trustedHost: Uri.tryParse(_baseUrl)?.host,
      );
      return decideUpdate(release, await _currentBuild());
    } on DioException {
      return const UpdateResult(UpdateStatus.unavailable);
    }
  }
}

final updateServiceProvider = Provider<UpdateService>((ref) => UpdateService());

final updateCheckProvider = FutureProvider.autoDispose<UpdateResult>(
  (ref) => ref.watch(updateServiceProvider).check(),
);
