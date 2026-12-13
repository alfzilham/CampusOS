import "package:campusos/core/providers.dart";
import "package:campusos/features/auth/data/auth_service.dart";
import "package:campusos/features/auth/data/public_config.dart";
import "package:campusos/features/home/data/home_repository.dart";
import "package:campusos/features/home/domain/campus_models.dart";
import "package:campusos/main.dart" as app;
import "package:flutter_appauth/flutter_appauth.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:flutter_secure_storage/flutter_secure_storage.dart";
import "package:flutter_test/flutter_test.dart";
import "package:integration_test/integration_test.dart";
import "package:intl/date_symbol_data_local.dart";
import "package:intl/intl.dart";
import "package:material_ui/material_ui.dart";

import "package:campusos/core/storage/token_store.dart";

class _MemoryTokenStore extends TokenStore {
  _MemoryTokenStore() : super(const FlutterSecureStorage());

  String? accessToken;
  String? refreshToken;

  @override
  Future<String?> readAccessToken() async => accessToken;

  @override
  Future<String?> readRefreshToken() async => refreshToken;

  @override
  Future<String?> readIdToken() async => null;

  @override
  Future<DateTime?> readExpiry() async => null;

  @override
  Future<void> save({
    required String accessToken,
    required DateTime? expiresAt,
    String? refreshToken,
    String? idToken,
    Iterable<String>? scopes,
  }) async {
    this.accessToken = accessToken;
    this.refreshToken = refreshToken;
  }

  @override
  Future<void> clear() async {
    accessToken = null;
    refreshToken = null;
  }
}

class _FakeAuthService extends AuthService {
  _FakeAuthService({this.failSignIn = false})
    : super(appAuth: const FlutterAppAuth(), tokenStore: _MemoryTokenStore());

  final bool failSignIn;
  bool signedIn = false;
  bool signedOut = false;

  @override
  Future<void> signIn() async {
    if (failSignIn) throw Exception("Gagal masuk.");
    signedIn = true;
  }

  @override
  Future<String?> accessToken({bool forceRefresh = false}) async =>
      signedIn ? "test-access-token" : null;

  @override
  Future<bool> hasScope(String scope) async => true;

  @override
  Future<void> signOut() async {
    signedOut = true;
    signedIn = false;
  }
}

const _homeData = HomeData(
  profile: Profile(id: "u1", name: "Mahasiswa Uji", email: "uji@kampus.ac.id", role: "student"),
  tasks: [],
  events: [],
  scheduleAvailable: true,
);

Future<void> _pumpApp(WidgetTester tester, _FakeAuthService auth) async {
  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        authServiceProvider.overrideWithValue(auth),
        homeDataProvider.overrideWith((ref) async => _homeData),
        publicConfigProvider.overrideWith(
          (ref) async => const PublicConfig(
            signupEnabled: true,
            allowedEmailDomains: ["ac.id"],
          ),
        ),
      ],
      child: const app.CampusOSApp(),
    ),
  );
  await tester.pumpAndSettle();
}

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  setUpAll(() async {
    await initializeDateFormatting("id_ID");
    Intl.defaultLocale = "id_ID";
  });

  testWidgets("login opens the app shell and logout returns to the login screen", (
    tester,
  ) async {
    final auth = _FakeAuthService();
    await _pumpApp(tester, auth);

    expect(find.text("Masuk dengan CampusOS"), findsOneWidget);
    expect(find.text("Beranda"), findsNothing);

    await tester.tap(find.text("Masuk dengan CampusOS"));
    await tester.pumpAndSettle();

    expect(auth.signedIn, isTrue);
    expect(find.text("Beranda"), findsWidgets);

    await tester.tap(find.text("Lainnya").last);
    await tester.pumpAndSettle();
    final signOut = find.text("Keluar");
    await tester.dragUntilVisible(
      signOut,
      find.byType(ListView).first,
      const Offset(0, -400),
    );
    await tester.tap(signOut);
    await tester.pumpAndSettle();

    expect(auth.signedOut, isTrue);
    expect(find.text("Masuk dengan CampusOS"), findsOneWidget);
  });

  testWidgets("a failed login shows the error and stays on the login screen", (tester) async {
    final auth = _FakeAuthService(failSignIn: true);
    await _pumpApp(tester, auth);

    await tester.tap(find.text("Masuk dengan CampusOS"));
    await tester.pumpAndSettle();

    expect(find.textContaining("Gagal masuk."), findsOneWidget);
    expect(find.text("Masuk dengan CampusOS"), findsOneWidget);
    expect(find.text("Beranda"), findsNothing);
  });
}
