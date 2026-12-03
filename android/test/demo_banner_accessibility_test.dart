import "package:campusos/core/router/app_router.dart";
import "package:campusos/core/theme/campus_theme.dart";
import "package:campusos/features/auth/presentation/auth_controller.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:flutter_test/flutter_test.dart";
import "package:material_ui/material_ui.dart";

void main() {
  testWidgets("demo banner keeps readable dark text in dark theme", (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [authControllerProvider.overrideWith(_DemoAuthController.new)],
        child: MaterialApp(
          theme: CampusTheme.dark(),
          home: const AppShell(location: "/app", child: SizedBox.expand()),
        ),
      ),
    );
    await tester.pumpAndSettle();

    final label = tester.widget<Text>(find.text("Mode demo · seluruh data bersifat fiktif"));
    expect(label.style?.color, CampusTheme.dark().colorScheme.onSecondary);
  });
}

class _DemoAuthController extends AuthController {
  @override
  AuthState build() => const AuthState(isAuthenticated: true, isDemo: true);
}
