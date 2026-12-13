import "package:dio/dio.dart";
import "package:flutter_appauth/flutter_appauth.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:flutter_secure_storage/flutter_secure_storage.dart";

import "../../../core/config/app_config.dart";
import "../../../core/errors/app_error.dart";
import "../../../core/storage/token_store.dart";

final tokenStoreProvider = Provider<TokenStore>((ref) => TokenStore(const FlutterSecureStorage()));
final authServiceProvider = Provider<AuthService>(
  (ref) => AuthService(appAuth: const FlutterAppAuth(), tokenStore: ref.watch(tokenStoreProvider)),
);

class AuthService {
  static const oauthScopes = [
    "openid",
    "profile",
    "offline_access",
    "profile:read",
    "tasks:read",
    "schedule:read",
    "academic:read",
    "notifications:read",
    "notifications:write",
    "academic:write",
  ];

  AuthService({
    required this._appAuth,
    required this._tokenStore,
    String? clientId,
    String? redirectUri,
    String? discoveryUrl,
    String? resource,
    List<String>? scopes,
    Dio? revokeClient,
  }) : _clientId = clientId ?? AppConfig.oauthClientId,
       _redirectUri = redirectUri ?? AppConfig.redirectUri,
       _discoveryUrl = discoveryUrl ?? AppConfig.discoveryUrl,
       _resource = resource ?? AppConfig.resource,
       _scopes = scopes ?? oauthScopes,
       _revokeClient =
           revokeClient ?? Dio(BaseOptions(contentType: Headers.formUrlEncodedContentType));

  final FlutterAppAuth _appAuth;
  final TokenStore _tokenStore;
  final String _clientId;
  final String _redirectUri;
  final String _discoveryUrl;
  final String _resource;
  final List<String> _scopes;
  final Dio _revokeClient;
  Future<String?>? _refreshing;

  Future<void> signIn() async {
    if (_clientId.isEmpty) {
      throw const AppError("ID klien OAuth belum diatur. Lihat android/README.md.");
    }

    final result = await _appAuth.authorizeAndExchangeCode(
      AuthorizationTokenRequest(
        _clientId,
        _redirectUri,
        discoveryUrl: _discoveryUrl,
        scopes: _scopes,
        additionalParameters: {"resource": _resource},
      ),
    );

    final accessToken = result.accessToken;
    if (accessToken == null) throw const AppError("CampusOS tidak menerima token akses.");
    await _tokenStore.save(
      accessToken: accessToken,
      refreshToken: result.refreshToken,
      idToken: result.idToken,
      expiresAt: result.accessTokenExpirationDateTime,
      scopes: result.scopes,
    );
  }

  /// Whether the stored token was granted [scope]. Sessions created before
  /// scopes were stored report false, so the UI can ask for a fresh sign-in.
  Future<bool> hasScope(String scope) async =>
      (await _tokenStore.readScopes())?.contains(scope) ?? false;

  Future<String?> accessToken({bool forceRefresh = false}) async {
    final token = await _tokenStore.readAccessToken();
    final expiry = await _tokenStore.readExpiry();
    final needsRefresh =
        forceRefresh ||
        token == null ||
        expiry == null ||
        expiry.isBefore(DateTime.now().add(const Duration(seconds: 45)));
    if (!needsRefresh) return token;

    final refreshToken = await _tokenStore.readRefreshToken();
    if (refreshToken == null || _clientId.isEmpty) {
      await _tokenStore.clear();
      return null;
    }

    final pending = _refreshing ??= _refresh(refreshToken);
    try {
      return await pending;
    } finally {
      if (identical(_refreshing, pending)) _refreshing = null;
    }
  }

  Future<String?> _refresh(String refreshToken) async {
    try {
      final result = await _appAuth.token(
        TokenRequest(
          _clientId,
          _redirectUri,
          discoveryUrl: _discoveryUrl,
          refreshToken: refreshToken,
          // Scope is intentionally omitted: the refresh token only carries the
          // granted API scopes, so re-sending protocol scopes such as openid
          // makes the server reject the refresh with invalid_scope.
          additionalParameters: {"resource": _resource},
        ),
      );
      final accessToken = result.accessToken;
      if (accessToken == null) throw const AppError("Sesi CampusOS berakhir. Silakan masuk lagi.");
      await _tokenStore.save(
        accessToken: accessToken,
        refreshToken: result.refreshToken ?? refreshToken,
        idToken: result.idToken,
        expiresAt: result.accessTokenExpirationDateTime,
        scopes: result.scopes,
      );
      return accessToken;
    } catch (error) {
      // Keep the refresh token on transient failures so a later attempt can
      // succeed; only a rejected grant means the session is really over.
      if (_isTerminalRefreshError(error)) await _tokenStore.clear();
      return null;
    }
  }

  static bool _isTerminalRefreshError(Object error) {
    if (error is! FlutterAppAuthPlatformException) return false;
    const terminal = {
      "invalid_grant",
      "invalid_client",
      "invalid_scope",
      "unauthorized_client",
    };
    return terminal.contains(error.platformErrorDetails.error);
  }

  Future<void> signOut() async {
    final refreshToken = await _tokenStore.readRefreshToken();
    if (refreshToken != null && _clientId.isNotEmpty) {
      try {
        await _revokeClient.post<void>(
          "${AppConfig.apiBaseUrl}/api/v1/auth/oauth2/revoke",
          data: {
            "token": refreshToken,
            "token_type_hint": "refresh_token",
            "client_id": _clientId,
          },
        );
      } on DioException {
        // Local sign-out still succeeds when the device is offline.
      }
    }
    await _tokenStore.clear();
  }
}
