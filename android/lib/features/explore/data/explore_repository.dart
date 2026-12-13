import "package:flutter_riverpod/flutter_riverpod.dart";

import "../../../core/providers.dart";
import "../../academic/domain/academic_records.dart";

final exploreOfferingsProvider = FutureProvider.family<List<ClassOfferingSummary>, String>(
  (ref, query) =>
      ref.watch(apiClientProvider).getOfferings(q: query.isEmpty ? null : query, limit: 50),
);
