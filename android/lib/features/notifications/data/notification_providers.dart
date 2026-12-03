import "package:flutter_riverpod/flutter_riverpod.dart";

import "../../../core/errors/app_error.dart";
import "../../auth/presentation/auth_controller.dart";
import "../domain/campus_notification.dart";
import "notification_repository.dart";

final demoNotificationsProvider =
    NotifierProvider<DemoNotificationsController, List<CampusNotification>>(
      DemoNotificationsController.new,
    );

class DemoNotificationsController extends Notifier<List<CampusNotification>> {
  @override
  List<CampusNotification> build() => [
    CampusNotification(
      id: "demo-task-1",
      kind: "tugas",
      title: "Tugas baru: Algoritma Dasar",
      body: "Dosen menambahkan latihan untuk kelas IF101.",
      href: "/app/tugas/t1",
      createdAt: DateTime.utc(2026, 12, 4, 2),
      read: false,
      readAt: null,
    ),
    CampusNotification(
      id: "demo-class-1",
      kind: "kelas",
      title: "Materi kelas diperbarui",
      body: "Ada catatan baru di kelas Pengantar Teknologi Informasi.",
      href: "/app/kelas",
      createdAt: DateTime.utc(2026, 12, 3, 5, 30),
      read: false,
      readAt: null,
    ),
    CampusNotification(
      id: "demo-attendance-1",
      kind: "absensi",
      title: "Rekap presensi tersedia",
      body: "Ringkasan kehadiran kelasmu sudah diperbarui.",
      href: null,
      createdAt: DateTime.utc(2026, 12, 2, 7),
      read: true,
      readAt: DateTime.utc(2026, 12, 2, 7, 10),
    ),
  ];

  void markRead(String id) {
    state = [
      for (final item in state)
        if (item.id == id) item.copyWith(read: true, readAt: DateTime.now().toUtc()) else item,
    ];
  }

  void markAllRead() {
    final now = DateTime.now().toUtc();
    state = [for (final item in state) item.read ? item : item.copyWith(read: true, readAt: now)];
  }
}

final notificationPageProvider = FutureProvider.family<NotificationPage, NotificationQuery>((
  ref,
  query,
) {
  if (ref.watch(authControllerProvider).isDemo) {
    var items = [...ref.watch(demoNotificationsProvider)]
      ..sort((first, second) => second.createdAt.compareTo(first.createdAt));
    if (query.unreadOnly) items = items.where((item) => !item.read).toList(growable: false);
    final total = items.length;
    final start = (query.page - 1) * notificationPageSize;
    final pageItems = start >= total
        ? <CampusNotification>[]
        : items.skip(start).take(notificationPageSize).toList(growable: false);
    return NotificationPage(
      items: pageItems,
      page: query.page,
      total: total,
      totalPages: total == 0 ? 0 : (total / notificationPageSize).ceil(),
    );
  }
  return ref.watch(notificationRepositoryProvider).loadPage(query);
});

final notificationUnreadCountProvider = FutureProvider<int>((ref) async {
  if (ref.watch(authControllerProvider).isDemo) {
    return ref.watch(demoNotificationsProvider).where((item) => !item.read).length;
  }
  final page = await ref
      .watch(notificationRepositoryProvider)
      .loadPage(
        const NotificationQuery(page: 1, unreadOnly: true),
      );
  return page.total;
});

final notificationAllCountProvider = FutureProvider<int>((ref) async {
  if (ref.watch(authControllerProvider).isDemo) {
    return ref.watch(demoNotificationsProvider).length;
  }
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
