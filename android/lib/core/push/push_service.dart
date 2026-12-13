import "package:flutter_riverpod/flutter_riverpod.dart";

/// Client-side push abstraction.
///
/// A Firebase-backed implementation is added only after the owner provides the
/// Firebase configuration. Until then the app runs with
/// [UnconfiguredPushService] and never asks for a device token, so no push
/// dependency or manifest entry is shipped.
///
/// The backend endpoint that will receive the token is tracked in issue #277.
abstract interface class PushService {
  bool get isConfigured;

  /// Returns the FCM registration token, or null when push is not configured.
  Future<String?> obtainToken();

  Future<void> deleteToken();
}

class UnconfiguredPushService implements PushService {
  const UnconfiguredPushService();

  @override
  bool get isConfigured => false;

  @override
  Future<String?> obtainToken() async => null;

  @override
  Future<void> deleteToken() async {}
}

final pushServiceProvider = Provider<PushService>((ref) => const UnconfiguredPushService());

/// Registers the device token with the backend once both the Firebase
/// implementation and the device-token endpoint (#277) exist.
class PushTokenRegistrar {
  const PushTokenRegistrar(this._pushService, this._upload);

  final PushService _pushService;
  final Future<void> Function(String token) _upload;

  Future<String?> register() async {
    final token = await _pushService.obtainToken();
    if (token == null) return null;
    await _upload(token);
    return token;
  }

  Future<void> unregister() async {
    await _pushService.deleteToken();
  }
}
