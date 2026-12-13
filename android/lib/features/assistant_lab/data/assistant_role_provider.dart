import "package:flutter_riverpod/flutter_riverpod.dart";

import "../../../core/providers.dart";
import "../../auth/presentation/auth_controller.dart";

final assistantRoleProvider = FutureProvider<bool>((ref) async {
  final auth = ref.watch(authControllerProvider);
  if (!auth.isAuthenticated) return false;
  final profile = await ref.watch(apiClientProvider).getProfile();
  return profile.role == "assistant";
});
