import "package:flutter_riverpod/flutter_riverpod.dart";

import "../../../core/errors/app_error.dart";
import "../domain/campus_notification.dart";
import "notification_repository.dart";

final notificationPageProvider = FutureProvider.family<NotificationPage, NotificationQuery>((
  ref,
  query,
) {
  return ref.watch(notificationRepositoryProvider).loadPage(query);
});

final notificationUnreadCountProvider = FutureProvider<int>((ref) async {
  final page = await ref
      .watch(notificationRepositoryProvider)
      .loadPage(
        const NotificationQuery(page: 1, unreadOnly: true),
      );
  return page.total;
});

final notificationAllCountProvider = FutureProvider<int>((ref) async {
  final page = await ref
      .watch(notificationRepositoryProvider)
      .loadPage(
        const NotificationQuery(page: 1, unreadOnly: false),
      );
  return page.total;
});

String notificationErrorMessage(Object error) {
  if (error is AppError) return error.message;
  final message = error.toString();
  if (message.contains("SocketException") || message.contains("connection error")) {
    return "Periksa koneksi internet atau pastikan server sedang berjalan.";
  }
  return message;
}
