import "package:flutter_secure_storage/flutter_secure_storage.dart";

class TokenStore {
  TokenStore(this._storage);

  final FlutterSecureStorage _storage;

  static const _accessTokenKey = "campusos.access_token";
  static const _refreshTokenKey = "campusos.refresh_token";
  static const _idTokenKey = "campusos.id_token";
  static const _expiresAtKey = "campusos.expires_at";
  static const _scopesKey = "campusos.scopes";

  Future<String?> readAccessToken() => _storage.read(key: _accessTokenKey);
  Future<String?> readRefreshToken() => _storage.read(key: _refreshTokenKey);
  Future<String?> readIdToken() => _storage.read(key: _idTokenKey);

  /// Granted OAuth scopes, space separated, as returned by the token endpoint.
  /// Null for sessions created before scopes were stored.
  Future<Set<String>?> readScopes() async {
    final value = await _storage.read(key: _scopesKey);
    if (value == null) return null;
    return value.split(" ").where((scope) => scope.isNotEmpty).toSet();
  }

  Future<DateTime?> readExpiry() async {
    final value = await _storage.read(key: _expiresAtKey);
    final milliseconds = value == null ? null : int.tryParse(value);
    return milliseconds == null ? null : DateTime.fromMillisecondsSinceEpoch(milliseconds);
  }

  Future<void> save({
    required String accessToken,
    required DateTime? expiresAt,
    String? refreshToken,
    String? idToken,
    Iterable<String>? scopes,
  }) async {
    await _storage.write(key: _accessTokenKey, value: accessToken);
    if (refreshToken != null) await _storage.write(key: _refreshTokenKey, value: refreshToken);
    if (idToken != null) await _storage.write(key: _idTokenKey, value: idToken);
    if (expiresAt != null) {
      await _storage.write(key: _expiresAtKey, value: "${expiresAt.millisecondsSinceEpoch}");
    }
    if (scopes != null) await _storage.write(key: _scopesKey, value: scopes.join(" "));
  }

  Future<void> clear() async {
    await Future.wait([
      _storage.delete(key: _accessTokenKey),
      _storage.delete(key: _refreshTokenKey),
      _storage.delete(key: _idTokenKey),
      _storage.delete(key: _expiresAtKey),
      _storage.delete(key: _scopesKey),
    ]);
  }
}
