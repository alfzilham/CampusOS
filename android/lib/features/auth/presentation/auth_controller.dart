import "package:flutter_riverpod/flutter_riverpod.dart";

import "../data/auth_service.dart";

class AuthState {
  const AuthState({
    this.isAuthenticated = false,
    this.isDemo = false,
    this.demoRole = "student",
    this.isLoading = false,
    this.error,
  });

  final bool isAuthenticated;
  final bool isDemo;
  final String demoRole;
  final bool isLoading;
  final String? error;

  AuthState copyWith({
    bool? isAuthenticated,
    bool? isDemo,
    String? demoRole,
    bool? isLoading,
    String? error,
  }) => AuthState(
    isAuthenticated: isAuthenticated ?? this.isAuthenticated,
    isDemo: isDemo ?? this.isDemo,
    demoRole: demoRole ?? this.demoRole,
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
      state = AuthState(error: error.toString());
    }
  }

  void enterDemo({bool assistant = false}) => state = AuthState(
    isAuthenticated: true,
    isDemo: true,
    demoRole: assistant ? "assistant" : "student",
  );

  Future<void> signOut() async {
    if (!state.isDemo) await _authService.signOut();
    state = const AuthState();
  }
}

final authControllerProvider = NotifierProvider<AuthController, AuthState>(AuthController.new);
