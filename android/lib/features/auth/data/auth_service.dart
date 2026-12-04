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
  ];

  AuthService({required this._appAuth, required this._tokenStore});

  final FlutterAppAuth _appAuth;
  final TokenStore _tokenStore;
  Future<String?>? _refreshing;

  Future<void> signIn() async {
    if (AppConfig.oauthClientId.isEmpty) {
      throw const AppError("ID klien OAuth belum diatur. Lihat android/README.md.");
    }

    final result = await _appAuth.authorizeAndExchangeCode(
      AuthorizationTokenRequest(
        AppConfig.oauthClientId,
        AppConfig.redirectUri,
        discoveryUrl: AppConfig.discoveryUrl,
        scopes: oauthScopes,
        additionalParameters: const {"resource": AppConfig.resource},
      ),
    );

    final accessToken = result.accessToken;
    if (accessToken == null) throw const AppError("CampusOS tidak menerima token akses.");
    await _tokenStore.save(
      accessToken: accessToken,
      refreshToken: result.refreshToken,
      idToken: result.idToken,
      expiresAt: result.accessTokenExpirationDateTime,
    );
  }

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
    if (refreshToken == null || AppConfig.oauthClientId.isEmpty) {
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
          AppConfig.oauthClientId,
          AppConfig.redirectUri,
          discoveryUrl: AppConfig.discoveryUrl,
          refreshToken: refreshToken,
          scopes: oauthScopes,
          additionalParameters: const {"resource": AppConfig.resource},
        ),
      );
      final accessToken = result.accessToken;
      if (accessToken == null) throw const AppError("Sesi CampusOS berakhir. Silakan masuk lagi.");
      await _tokenStore.save(
        accessToken: accessToken,
        refreshToken: result.refreshToken ?? refreshToken,
        idToken: result.idToken,
        expiresAt: result.accessTokenExpirationDateTime,
      );
      return accessToken;
    } catch (_) {
      await _tokenStore.clear();
      return null;
    }
  }

  Future<void> signOut() async {
    final refreshToken = await _tokenStore.readRefreshToken();
    if (refreshToken != null && AppConfig.oauthClientId.isNotEmpty) {
      try {
        await Dio(
          BaseOptions(contentType: Headers.formUrlEncodedContentType),
        ).post<void>(
          "${AppConfig.apiBaseUrl}/api/v1/auth/oauth2/revoke",
          data: {
            "token": refreshToken,
            "token_type_hint": "refresh_token",
            "client_id": AppConfig.oauthClientId,
          },
        );
      } on DioException {
        // Local sign-out still succeeds when the device is offline.
      }
    }
    await _tokenStore.clear();
  }
}
