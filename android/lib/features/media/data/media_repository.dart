import "package:flutter_riverpod/flutter_riverpod.dart";

import "../../../core/network/api_client.dart";
import "../../../core/providers.dart";
import "../domain/media_models.dart";

final mediaListProvider = FutureProvider<List<MediaFile>>(
  (ref) => ref.watch(apiClientProvider).getMedia(limit: 100),
);

final mediaRepositoryProvider = Provider<MediaRepository>(
  (ref) => MediaRepository(ref.watch(apiClientProvider)),
);

class MediaRepository {
  const MediaRepository(this._apiClient);

  final ApiClient _apiClient;

  Future<MediaDownload> downloadUrl(String mediaId) => _apiClient.getMediaUrl(mediaId);
}
