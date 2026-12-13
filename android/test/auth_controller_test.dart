import "package:campusos/core/storage/token_store.dart";
import "package:campusos/features/auth/data/auth_service.dart";
import "package:campusos/features/auth/presentation/auth_controller.dart";
import "package:flutter_appauth/flutter_appauth.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:flutter_secure_storage/flutter_secure_storage.dart";
import "package:flutter_test/flutter_test.dart";

class _FakeAuthService extends AuthService {
  _FakeAuthService({this.failWith})
    : super(
        appAuth: const FlutterAppAuth(),
        tokenStore: TokenStore(const FlutterSecureStorage()),
      );

  final Object? failWith;
  bool signedIn = false;

  @override
  Future<void> signIn() async {
    if (failWith case final error?) throw error;
    signedIn = true;
  }

  @override
  Future<String?> accessToken({bool forceRefresh = false}) async => signedIn ? "test-token" : null;

  @override
  Future<void> signOut() async {
    signedIn = false;
  }
}

FlutterAppAuthUserCancelledException _cancelled() => FlutterAppAuthUserCancelledException(
  code: "1",
  message: "User cancelled flow",
  platformErrorDetails: FlutterAppAuthPlatformErrorDetails(
    type: "0",
    code: "1",
    errorDescription: "User cancelled flow",
  ),
);

void main() {
  test("a cancelled sign-in shows a friendly Indonesian message", () async {
    final container = ProviderContainer(
      overrides: [
        authServiceProvider.overrideWithValue(_FakeAuthService(failWith: _cancelled())),
      ],
    );
    addTearDown(container.dispose);

    await container.read(authControllerProvider.notifier).signIn();

    final state = container.read(authControllerProvider);
    expect(state.isAuthenticated, isFalse);
    expect(state.error, "Masuk dibatalkan. Silakan coba lagi.");
    expect(state.error, isNot(contains("FlutterAppAuth")));
    expect(state.error, isNot(contains("User cancelled flow")));
  });

  test("a platform sign-in failure never exposes raw exception text", () async {
    final container = ProviderContainer(
      overrides: [
        authServiceProvider.overrideWithValue(
          _FakeAuthService(
            failWith: FlutterAppAuthPlatformException(
              code: "1",
              message: "Some platform detail",
              platformErrorDetails: FlutterAppAuthPlatformErrorDetails(
                code: "1",
                errorDescription: "Some platform detail",
              ),
            ),
          ),
        ),
      ],
    );
    addTearDown(container.dispose);

    await container.read(authControllerProvider.notifier).signIn();

    final state = container.read(authControllerProvider);
    expect(state.error, "Masuk belum dapat diselesaikan. Periksa koneksi lalu coba lagi.");
    expect(state.error, isNot(contains("Some platform detail")));
  });

  test("a successful sign-in marks the session authenticated", () async {
    final container = ProviderContainer(
      overrides: [authServiceProvider.overrideWithValue(_FakeAuthService())],
    );
    addTearDown(container.dispose);

    await container.read(authControllerProvider.notifier).signIn();

    expect(container.read(authControllerProvider).isAuthenticated, isTrue);
    expect(container.read(authControllerProvider).error, isNull);
  });
}
