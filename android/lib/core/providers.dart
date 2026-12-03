import "package:flutter_riverpod/flutter_riverpod.dart";

import "../features/auth/data/auth_service.dart";
import "../features/auth/presentation/auth_controller.dart";
import "../features/home/data/home_repository.dart";
import "network/api_client.dart";

final apiClientProvider = Provider<ApiClient>((ref) {
  final authService = ref.watch(authServiceProvider);
  return ApiClient(dio: createCampusDio(authService));
});

final homeRepositoryProvider = Provider<HomeRepository>(
  (ref) => HomeRepository(ref.watch(apiClientProvider)),
);

final homeDataProvider = FutureProvider<HomeData>((ref) {
  if (ref.watch(authControllerProvider).isDemo) return demoHomeData();
  return ref.watch(homeRepositoryProvider).load();
});
