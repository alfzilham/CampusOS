import "package:flutter_riverpod/flutter_riverpod.dart";

import "../../../core/errors/app_error.dart";
import "../../../core/network/api_client.dart";
import "../../../core/providers.dart";
import "../domain/campus_notification.dart";

final notificationRepositoryProvider = Provider<NotificationRepository>(
  (ref) => NotificationRepository(ref.watch(apiClientProvider)),
);

class NotificationRepository {
  const NotificationRepository(this._apiClient);

  final ApiClient _apiClient;

  Future<NotificationPage> loadPage(NotificationQuery query) async => NotificationPage.fromEnvelope(
    await _apiClient.getNotificationPage(
      page: query.page,
      limit: notificationPageSize,
      unreadOnly: query.unreadOnly,
    ),
  );

  Future<void> markRead(String id, {required bool read}) async {
    final updated = await _apiClient.updateNotificationReadState(id, read: read);
    if (updated.id != id || updated.read != read) {
      throw const AppError("Status baca notifikasi tidak sesuai dengan perubahan yang diminta.");
    }
  }

  Future<int> markAllRead() => _apiClient.markAllNotificationsRead();
}
