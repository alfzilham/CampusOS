import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:flutter_appauth/flutter_appauth.dart";

import "../../../core/errors/app_error.dart";
import "../data/auth_service.dart";

class AuthState {
  const AuthState({
    this.isAuthenticated = false,
    this.isLoading = false,
    this.error,
    this.missingWriteScope = false,
  });

  final bool isAuthenticated;
  final bool isLoading;
  final String? error;

  /// The stored session predates the academic:write grant (or the server did
  /// not grant it). The UI asks for a fresh sign-in instead of letting write
  /// actions fail with 403.
  final bool missingWriteScope;

  AuthState copyWith({
    bool? isAuthenticated,
    bool? isLoading,
    String? error,
    bool? missingWriteScope,
  }) => AuthState(
    isAuthenticated: isAuthenticated ?? this.isAuthenticated,
    isLoading: isLoading ?? this.isLoading,
    error: error,
    missingWriteScope: missingWriteScope ?? this.missingWriteScope,
  );
}

class AuthController extends Notifier<AuthState> {
  @override
  AuthState build() => const AuthState();

  AuthService get _authService => ref.read(authServiceProvider);

  Future<void> restoreSession() async {
    final token = await _authService.accessToken();
    final missing = token != null && !await _authService.hasScope("academic:write");
    state = AuthState(isAuthenticated: token != null, missingWriteScope: missing);
  }

  Future<void> signIn() async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      await _authService.signIn();
      final missing = !await _authService.hasScope("academic:write");
      state = AuthState(isAuthenticated: true, missingWriteScope: missing);
    } catch (error) {
      state = AuthState(error: authErrorMessage(error));
    }
  }

  /// Ends the old session and starts a new authorization so the server can
  /// grant the current scope set (academic:write).
  Future<void> reauthenticate() async {
    await _authService.signOut();
    state = const AuthState();
    await signIn();
  }

  Future<void> signOut() async {
    await _authService.signOut();
    state = const AuthState();
  }
}

final authControllerProvider = NotifierProvider<AuthController, AuthState>(AuthController.new);

/// True when the session is authenticated and carries academic:write.
bool canWriteAcademic(AuthState auth) => auth.isAuthenticated && !auth.missingWriteScope;

/// Maps sign-in failures to short Indonesian messages. Raw exception text is
/// never shown in the UI.
String authErrorMessage(Object error) {
  if (error is AppError) return error.message;
  if (error is FlutterAppAuthUserCancelledException) {
    return "Masuk dibatalkan. Silakan coba lagi.";
  }
  if (error is FlutterAppAuthPlatformException) {
    return "Masuk belum dapat diselesaikan. Periksa koneksi lalu coba lagi.";
  }
  return "Masuk belum dapat diselesaikan. Coba lagi.";
}
