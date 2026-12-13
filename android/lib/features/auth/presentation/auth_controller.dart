import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:flutter_appauth/flutter_appauth.dart";

import "../../../core/errors/app_error.dart";
import "../data/auth_service.dart";

class AuthState {
  const AuthState({this.isAuthenticated = false, this.isLoading = false, this.error});

  final bool isAuthenticated;
  final bool isLoading;
  final String? error;

  AuthState copyWith({bool? isAuthenticated, bool? isLoading, String? error}) => AuthState(
    isAuthenticated: isAuthenticated ?? this.isAuthenticated,
    isLoading: isLoading ?? this.isLoading,
    error: error,
  );
}

class AuthController extends Notifier<AuthState> {
  @override
  AuthState build() => const AuthState();

  AuthService get _authService => ref.read(authServiceProvider);

  Future<void> restoreSession() async {
    final token = await _authService.accessToken();
    state = AuthState(isAuthenticated: token != null);
  }

  Future<void> signIn() async {
    state = state.copyWith(isLoading: true, error: null);
    try {
      await _authService.signIn();
      state = const AuthState(isAuthenticated: true);
    } catch (error) {
      state = AuthState(error: authErrorMessage(error));
    }
  }

  Future<void> signOut() async {
    await _authService.signOut();
    state = const AuthState();
  }
}

final authControllerProvider = NotifierProvider<AuthController, AuthState>(AuthController.new);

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
