import "package:flutter_riverpod/flutter_riverpod.dart";

import "../../../core/errors/app_error.dart";
import "../../../core/network/api_client.dart";
import "../../../core/providers.dart";
import "../domain/media_models.dart";
import "file_pick.dart";

final mediaListProvider = FutureProvider<List<MediaFile>>(
  (ref) => ref.watch(apiClientProvider).getMedia(limit: 100),
);

final mediaRepositoryProvider = Provider<MediaRepository>(
  (ref) => MediaRepository(ref.watch(apiClientProvider)),
);

class MediaRepository {
  const MediaRepository(this._apiClient);

  static const maxUploadBytes = 4 * 1024 * 1024;
  static const allowedContentTypes = {
    "application/pdf",
    "image/png",
    "image/jpeg",
    "image/webp",
    "text/plain",
  };

  final ApiClient _apiClient;

  Future<MediaDownload> downloadUrl(String mediaId) => _apiClient.getMediaUrl(mediaId);

  Future<MediaFile> upload(PickedFile file) {
    if (file.bytes.length > maxUploadBytes) {
      throw const AppError("Berkas melebihi batas 4 MiB.");
    }
    final contentType = file.contentType;
    if (contentType == null || !allowedContentTypes.contains(contentType)) {
      throw const AppError("Jenis berkas tidak didukung. Gunakan PDF, PNG, JPEG, WebP, atau teks.");
    }
    return _apiClient.uploadMedia(
      filename: file.name,
      bytes: file.bytes,
      contentType: contentType,
    );
  }
}
