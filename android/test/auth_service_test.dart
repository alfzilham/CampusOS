import "dart:async";

import "package:dio/dio.dart";
import "package:flutter_appauth/flutter_appauth.dart";
import "package:flutter_secure_storage/flutter_secure_storage.dart";
import "package:flutter_test/flutter_test.dart";
import "package:mocktail/mocktail.dart";

import "package:campusos/core/errors/app_error.dart";
import "package:campusos/core/storage/token_store.dart";
import "package:campusos/features/auth/data/auth_service.dart";

class _MockAppAuth extends Mock implements FlutterAppAuth {}

class _MockDio extends Mock implements Dio {}

class _FakeAuthorizationTokenRequest extends Fake implements AuthorizationTokenRequest {}

class _FakeTokenRequest extends Fake implements TokenRequest {}

class _MemoryTokenStore extends TokenStore {
  _MemoryTokenStore() : super(const FlutterSecureStorage());

  String? accessToken;
  String? refreshToken;
  String? idToken;
  DateTime? expiresAt;
  Set<String>? scopes;
  int clearCount = 0;

  @override
  Future<String?> readAccessToken() async => accessToken;

  @override
  Future<String?> readRefreshToken() async => refreshToken;

  @override
  Future<String?> readIdToken() async => idToken;

  @override
  Future<Set<String>?> readScopes() async => scopes;

  @override
  Future<DateTime?> readExpiry() async => expiresAt;

  @override
  Future<void> save({
    required String accessToken,
    required DateTime? expiresAt,
    String? refreshToken,
    String? idToken,
    Iterable<String>? scopes,
  }) async {
    this.accessToken = accessToken;
    if (refreshToken != null) this.refreshToken = refreshToken;
    if (idToken != null) this.idToken = idToken;
    if (expiresAt != null) this.expiresAt = expiresAt;
    if (scopes != null) this.scopes = scopes.toSet();
  }

  @override
  Future<void> clear() async {
    clearCount += 1;
    accessToken = null;
    refreshToken = null;
    idToken = null;
    expiresAt = null;
    scopes = null;
  }
}

const _clientId = "campusos-mobile";
const _redirectUri = "com.campusos.app:/oauth2redirect";
const _discoveryUrl = "https://campus.test/api/v1/auth/.well-known/openid-configuration";
const _resource = "https://campus.test/api/v1";

void main() {
  late _MockAppAuth appAuth;
  late _MemoryTokenStore tokenStore;
  late _MockDio revokeClient;
  late AuthService service;

  setUpAll(() {
    registerFallbackValue(_FakeAuthorizationTokenRequest());
    registerFallbackValue(_FakeTokenRequest());
  });

  setUp(() {
    appAuth = _MockAppAuth();
    tokenStore = _MemoryTokenStore();
    revokeClient = _MockDio();
    service = AuthService(
      appAuth: appAuth,
      tokenStore: tokenStore,
      clientId: _clientId,
      redirectUri: _redirectUri,
      discoveryUrl: _discoveryUrl,
      resource: _resource,
      revokeClient: revokeClient,
    );
  });

  test("requests scopes used by server-mode API features", () {
    expect(
      AuthService.oauthScopes,
      containsAll([
        "openid",
        "profile",
        "offline_access",
        "profile:read",
        "tasks:read",
        "schedule:read",
        "academic:read",
        "notifications:read",
        "notifications:write",
      ]),
    );
  });

  test("requests academic:write now that the OAuth client allows it", () {
    expect(AuthService.oauthScopes, contains("academic:write"));
    expect(AuthService.oauthScopes, containsAll(["openid", "profile", "offline_access"]));
  });

  test("sign-in authorizes with PKCE parameters and stores the tokens", () async {
    final expiresAt = DateTime.now().add(const Duration(minutes: 10));
    when(() => appAuth.authorizeAndExchangeCode(any())).thenAnswer(
      (_) async => AuthorizationTokenResponse(
        "access-token",
        "refresh-token",
        expiresAt,
        "id-token",
        "Bearer",
        ["openid", "academic:read", "academic:write"],
        null,
        null,
      ),
    );

    await service.signIn();

    final request =
        verify(() => appAuth.authorizeAndExchangeCode(captureAny())).captured.single
            as AuthorizationTokenRequest;
    expect(request.clientId, _clientId);
    expect(request.redirectUrl, _redirectUri);
    expect(request.discoveryUrl, _discoveryUrl);
    expect(
      request.scopes,
      containsAll(["openid", "offline_access", "academic:read", "academic:write"]),
    );
    expect(request.additionalParameters?["resource"], _resource);
    expect(tokenStore.accessToken, "access-token");
    expect(tokenStore.refreshToken, "refresh-token");
    expect(tokenStore.idToken, "id-token");
    expect(tokenStore.expiresAt, expiresAt);
    expect(tokenStore.scopes, contains("academic:write"));
    expect(await service.hasScope("academic:write"), isTrue);
    expect(await service.hasScope("tasks:write"), isFalse);
  });

  test("a session without stored scopes reports the missing write scope", () async {
    expect(await service.hasScope("academic:write"), isFalse);
    tokenStore.scopes = {"openid", "academic:read"};
    expect(await service.hasScope("academic:write"), isFalse);
    tokenStore.scopes = {"openid", "academic:write"};
    expect(await service.hasScope("academic:write"), isTrue);
  });

  test("sign-in refuses to start without a client id", () async {
    service = AuthService(appAuth: appAuth, tokenStore: tokenStore, clientId: "");

    await expectLater(service.signIn(), throwsA(isA<AppError>()));
    verifyNever(() => appAuth.authorizeAndExchangeCode(any()));
  });

  test("a stored access token is reused until it is close to expiry", () async {
    tokenStore.accessToken = "cached-token";
    tokenStore.expiresAt = DateTime.now().add(const Duration(hours: 1));

    expect(await service.accessToken(), "cached-token");
    verifyNever(() => appAuth.token(any()));
  });

  test("an expired access token is refreshed and rotated tokens are stored", () async {
    final newExpiry = DateTime.now().add(const Duration(minutes: 10));
    tokenStore.accessToken = "old-token";
    tokenStore.refreshToken = "refresh-1";
    tokenStore.expiresAt = DateTime.now().subtract(const Duration(minutes: 1));
    when(() => appAuth.token(any())).thenAnswer(
      (_) async => TokenResponse(
        "new-token",
        "refresh-2",
        newExpiry,
        null,
        "Bearer",
        null,
        null,
      ),
    );

    expect(await service.accessToken(), "new-token");

    final request = verify(() => appAuth.token(captureAny())).captured.single as TokenRequest;
    expect(request.clientId, _clientId);
    expect(request.refreshToken, "refresh-1");
    expect(request.scopes, isNull);
    expect(request.additionalParameters?["resource"], _resource);
    expect(tokenStore.accessToken, "new-token");
    expect(tokenStore.refreshToken, "refresh-2");
    expect(tokenStore.expiresAt, newExpiry);
  });

  test("a missing refresh token clears the session", () async {
    expect(await service.accessToken(), isNull);
    expect(tokenStore.clearCount, 1);
    verifyNever(() => appAuth.token(any()));
  });

  test("a transient refresh failure keeps the session for a later retry", () async {
    tokenStore.accessToken = "old-token";
    tokenStore.refreshToken = "refresh-1";
    tokenStore.expiresAt = DateTime.now().subtract(const Duration(minutes: 1));
    when(() => appAuth.token(any())).thenThrow(Exception("network"));

    expect(await service.accessToken(), isNull);
    expect(tokenStore.clearCount, 0);
    expect(tokenStore.refreshToken, "refresh-1");
  });

  test("a rejected refresh grant clears the session", () async {
    tokenStore.accessToken = "old-token";
    tokenStore.refreshToken = "refresh-1";
    tokenStore.expiresAt = DateTime.now().subtract(const Duration(minutes: 1));
    when(() => appAuth.token(any())).thenThrow(
      FlutterAppAuthPlatformException(
        code: "1",
        platformErrorDetails: FlutterAppAuthPlatformErrorDetails(
          error: "invalid_grant",
          errorDescription: "invalid refresh token",
        ),
      ),
    );

    expect(await service.accessToken(), isNull);
    expect(tokenStore.clearCount, 1);
  });

  test("concurrent callers share a single refresh request", () async {
    final completer = Completer<TokenResponse>();
    tokenStore.accessToken = "old-token";
    tokenStore.refreshToken = "refresh-1";
    tokenStore.expiresAt = DateTime.now().subtract(const Duration(minutes: 1));
    when(() => appAuth.token(any())).thenAnswer((_) => completer.future);

    final first = service.accessToken();
    final second = service.accessToken();
    completer.complete(
      TokenResponse(
        "new-token",
        "refresh-2",
        DateTime.now().add(const Duration(minutes: 10)),
        null,
        "Bearer",
        null,
        null,
      ),
    );

    expect(await first, "new-token");
    expect(await second, "new-token");
    verify(() => appAuth.token(any())).called(1);
  });

  test("sign-out revokes the refresh token and clears local storage", () async {
    tokenStore.refreshToken = "refresh-1";
    when(() => revokeClient.post<void>(any(), data: any(named: "data"))).thenAnswer(
      (_) async => Response<void>(requestOptions: RequestOptions(path: "/")),
    );

    await service.signOut();

    final data =
        verify(
              () => revokeClient.post<void>(any(), data: captureAny(named: "data")),
            ).captured.single
            as Map<String, Object?>;
    expect(data["token"], "refresh-1");
    expect(data["token_type_hint"], "refresh_token");
    expect(data["client_id"], _clientId);
    expect(tokenStore.clearCount, 1);
    expect(tokenStore.refreshToken, isNull);
  });

  test("sign-out clears local storage even when revocation fails", () async {
    tokenStore.refreshToken = "refresh-1";
    when(() => revokeClient.post<void>(any(), data: any(named: "data"))).thenThrow(
      DioException(requestOptions: RequestOptions(path: "/")),
    );

    await service.signOut();

    expect(tokenStore.clearCount, 1);
  });
}
