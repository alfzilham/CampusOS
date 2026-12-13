import "package:flutter_riverpod/flutter_riverpod.dart";

import "../../../core/network/api_client.dart";
import "../../../core/providers.dart";
import "../../academic/domain/academic_records.dart";

final exploreOfferingsProvider = FutureProvider.family<List<ClassOfferingSummary>, String>(
  (ref, query) =>
      ref.watch(apiClientProvider).getOfferings(q: query.isEmpty ? null : query, limit: 50),
);

final exploreRepositoryProvider = Provider<ExploreRepository>(
  (ref) => ExploreRepository(ref.watch(apiClientProvider)),
);

class ExploreRepository {
  const ExploreRepository(this._apiClient);

  final ApiClient _apiClient;

  Future<Enrollment> join(String joinCode) => _apiClient.joinClass(joinCode: joinCode);
}
