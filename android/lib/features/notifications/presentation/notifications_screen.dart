import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:go_router/go_router.dart";
import "package:intl/intl.dart";

import "../../../core/config/campus_datetime.dart";
import "../../../core/theme/campus_theme.dart";
import "../../../core/widgets/async_panel.dart";
import "../../auth/presentation/auth_controller.dart";
import "../data/notification_providers.dart";
import "../data/notification_repository.dart";
import "../domain/campus_notification.dart";

class NotificationsScreen extends ConsumerStatefulWidget {
  const NotificationsScreen({super.key});

  @override
  ConsumerState<NotificationsScreen> createState() => _NotificationsScreenState();
}

class _NotificationsScreenState extends ConsumerState<NotificationsScreen> {
  int _page = 1;
  bool _unreadOnly = false;
  bool _mutating = false;

  @override
  Widget build(BuildContext context) {
    final query = NotificationQuery(page: _page, unreadOnly: _unreadOnly);
    final state = ref.watch(notificationPageProvider(query));
    final unreadCount = ref.watch(notificationUnreadCountProvider);
    final allCount = ref.watch(notificationAllCountProvider);
    final isDemo = ref.watch(authControllerProvider).isDemo;

    return Scaffold(
      appBar: AppBar(
        title: const Text("Notifikasi"),
        actions: [
          unreadCount.maybeWhen(
            data: (count) => IconButton(
              tooltip: "Tandai semua dibaca",
              onPressed: count == 0 || _mutating ? null : _markAllRead,
              icon: const Icon(Icons.done_all_rounded),
            ),
            orElse: () => const SizedBox.shrink(),
          ),
        ],
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
            child: Row(
              children: [
                Expanded(
                  child: _InboxFilter(
                    label: "Semua",
                    selected: !_unreadOnly,
                    onTap: () => setState(() {
                      _unreadOnly = false;
                      _page = 1;
                    }),
                  ),
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: _InboxFilter(
                    label: unreadCount.when(
                      data: (count) => "Belum dibaca ($count)",
                      loading: () => "Belum dibaca",
                      error: (_, _) => "Belum dibaca",
                    ),
                    selected: _unreadOnly,
                    onTap: () => setState(() {
                      _unreadOnly = true;
                      _page = 1;
                    }),
                  ),
                ),
              ],
            ),
          ),
          if (isDemo)
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 0, 16, 8),
              child: Align(
                alignment: Alignment.centerLeft,
                child: Text(
                  "Contoh notifikasi · data fiktif",
                  style: TextStyle(color: Theme.of(context).extension<CampusColors>()!.muted),
                ),
              ),
            ),
          Expanded(
            child: state.when(
              loading: () => const Center(child: CircularProgressIndicator()),
              error: (error, _) => AsyncPanel(
                title: "Notifikasi belum dapat dimuat",
                body: notificationErrorMessage(error),
                offline: true,
                onRetry: () => ref.invalidate(notificationPageProvider(query)),
              ),
              data: (data) => _NotificationList(
                data: data,
                unreadOnly: _unreadOnly,
                allCount: allCount.maybeWhen(data: (count) => count, orElse: () => null),
                busy: _mutating,
                onRefresh: () => _refresh(query),
                onOpen: _open,
                onPage: (page) => setState(() => _page = page),
                onShowAll: () => setState(() {
                  _unreadOnly = false;
                  _page = 1;
                }),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Future<void> _refresh(NotificationQuery query) async {
    try {
      await Future.wait([
        ref.refresh(notificationPageProvider(query).future),
        ref.refresh(notificationUnreadCountProvider.future),
        ref.refresh(notificationAllCountProvider.future),
      ]);
    } catch (_) {
      // The refreshed provider owns the visible error state.
    }
  }

  Future<void> _open(CampusNotification notification) async {
    final destination = safeNotificationLocation(notification.href);
    if (!notification.read) {
      setState(() => _mutating = true);
      try {
        if (ref.read(authControllerProvider).isDemo) {
          ref.read(demoNotificationsProvider.notifier).markRead(notification.id);
        } else {
          await ref.read(notificationRepositoryProvider).markRead(notification.id, read: true);
        }
        ref.invalidate(notificationPageProvider);
        ref.invalidate(notificationUnreadCountProvider);
        ref.invalidate(notificationAllCountProvider);
      } catch (error) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text(
                "Status baca belum dapat diperbarui: ${notificationErrorMessage(error)}",
              ),
            ),
          );
        }
        return;
      } finally {
        if (mounted) setState(() => _mutating = false);
      }
    }
    if (!mounted) return;
    if (destination != null) {
      context.go(destination);
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text("Notifikasi ini tidak memiliki halaman tujuan.")),
      );
    }
  }

  Future<void> _markAllRead() async {
    setState(() => _mutating = true);
    try {
      if (ref.read(authControllerProvider).isDemo) {
        ref.read(demoNotificationsProvider.notifier).markAllRead();
      } else {
        await ref.read(notificationRepositoryProvider).markAllRead();
      }
      if (!mounted) return;
      setState(() {
        _page = 1;
        _unreadOnly = false;
      });
      ref.invalidate(notificationPageProvider);
      ref.invalidate(notificationUnreadCountProvider);
      ref.invalidate(notificationAllCountProvider);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text("Semua notifikasi ditandai dibaca.")),
      );
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text("Notifikasi belum dapat diperbarui: ${notificationErrorMessage(error)}"),
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _mutating = false);
    }
  }
}

class _InboxFilter extends StatelessWidget {
  const _InboxFilter({required this.label, required this.selected, required this.onTap});

  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Semantics(
    button: true,
    selected: selected,
    label: "Filter $label",
    child: SizedBox(
      height: 48,
      child: FilterChip(
        label: Center(child: Text(label, maxLines: 1, overflow: TextOverflow.ellipsis)),
        selected: selected,
        onSelected: (_) => onTap(),
      ),
    ),
  );
}

class _NotificationList extends StatelessWidget {
  const _NotificationList({
    required this.data,
    required this.unreadOnly,
    required this.allCount,
    required this.busy,
    required this.onRefresh,
    required this.onOpen,
    required this.onPage,
    required this.onShowAll,
  });

  final NotificationPage data;
  final bool unreadOnly;
  final int? allCount;
  final bool busy;
  final Future<void> Function() onRefresh;
  final ValueChanged<CampusNotification> onOpen;
  final ValueChanged<int> onPage;
  final VoidCallback onShowAll;

  @override
  Widget build(BuildContext context) {
    final today = CampusDateTime.now();
    final items = data.items;
    bool isToday(CampusNotification item) {
      final date = CampusDateTime.inJakarta(item.createdAt);
      return date.year == today.year && date.month == today.month && date.day == today.day;
    }

    final currentItems = items.where(isToday).toList();
    final earlierItems = items.where((item) => !isToday(item)).toList();
    return RefreshIndicator(
      onRefresh: onRefresh,
      child: items.isEmpty
          ? ListView(
              physics: const AlwaysScrollableScrollPhysics(),
              padding: const EdgeInsets.symmetric(vertical: 28),
              children: [
                EmptyPanel(
                  title: unreadOnly
                      ? allCount != null && allCount! > 0
                            ? "Semua sudah dibaca"
                            : "Tidak ada notifikasi yang belum dibaca"
                      : "Belum ada notifikasi",
                  body: unreadOnly ? "Tidak ada notifikasi yang belum dibaca." : "Pemberitahuan akan muncul di sini setelah ada aktivitas yang menghasilkan notifikasi.",
                  icon: unreadOnly ? Icons.done_all_rounded : Icons.notifications_off_outlined,
                ),
                if (unreadOnly && allCount != null && allCount! > 0)
                  Center(
                    child: OutlinedButton(
                      onPressed: onShowAll,
                      child: const Text("Lihat semua notifikasi"),
                    ),
                  ),
              ],
            )
          : ListView(
              physics: const AlwaysScrollableScrollPhysics(),
              padding: const EdgeInsets.fromLTRB(16, 0, 16, 24),
              children: [
                if (currentItems.isNotEmpty) ...[
                  _SectionHeader(title: "Hari ini"),
                  ...currentItems.map(
                    (item) => _NotificationTile(
                      notification: item,
                      busy: busy,
                      onTap: () => onOpen(item),
                    ),
                  ),
                ],
                if (earlierItems.isNotEmpty) ...[
                  _SectionHeader(title: "Sebelumnya"),
                  ...earlierItems.map(
                    (item) => _NotificationTile(
                      notification: item,
                      busy: busy,
                      onTap: () => onOpen(item),
                    ),
                  ),
                ],
                if (data.totalPages > 1) ...[
                  const SizedBox(height: 12),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      IconButton.filledTonal(
                        tooltip: "Halaman sebelumnya",
                        onPressed: data.page > 1 ? () => onPage(data.page - 1) : null,
                        icon: const Icon(Icons.chevron_left_rounded),
                      ),
                      const SizedBox(width: 12),
                      Text("${data.page} / ${data.totalPages}"),
                      const SizedBox(width: 12),
                      IconButton.filledTonal(
                        tooltip: "Halaman selanjutnya",
                        onPressed: data.page < data.totalPages ? () => onPage(data.page + 1) : null,
                        icon: const Icon(Icons.chevron_right_rounded),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Center(child: Text("${data.total} notifikasi")),
                ],
              ],
            ),
    );
  }
}

class _SectionHeader extends StatelessWidget {
  const _SectionHeader({required this.title});

  final String title;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.fromLTRB(4, 12, 4, 8),
    child: Text(title, style: Theme.of(context).textTheme.titleSmall),
  );
}

class _NotificationTile extends StatelessWidget {
  const _NotificationTile({required this.notification, required this.busy, required this.onTap});

  final CampusNotification notification;
  final bool busy;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).extension<CampusColors>()!;
    final localDate = CampusDateTime.inJakarta(notification.createdAt);
    final date = DateFormat("d MMM, HH:mm", "id_ID").format(localDate);
    final icon = switch (notification.kind) {
      "tugas" => Icons.assignment_outlined,
      "kelas" => Icons.menu_book_outlined,
      "absensi" => Icons.fact_check_outlined,
      _ => Icons.notifications_none_rounded,
    };
    return Card(
      color: notification.read
          ? null
          : Theme.of(context).colorScheme.primaryContainer.withValues(alpha: 0.45),
      margin: const EdgeInsets.only(bottom: 8),
      child: Semantics(
        button: true,
        label:
            "${notification.read ? "Sudah dibaca" : "Belum dibaca"}. ${notification.title}. ${notification.body}. $date",
        child: ListTile(
          minTileHeight: 72,
          contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
          leading: Icon(
            icon,
            color: notification.read ? colors.muted : Theme.of(context).colorScheme.primary,
          ),
          title: Text(notification.title, style: Theme.of(context).textTheme.titleSmall),
          subtitle: Padding(
            padding: const EdgeInsets.only(top: 4),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(notification.body),
                const SizedBox(height: 4),
                Text(date, style: TextStyle(color: colors.muted)),
              ],
            ),
          ),
          trailing: notification.read
              ? const Icon(Icons.chevron_right_rounded)
              : Icon(Icons.circle, size: 10, color: Theme.of(context).colorScheme.primary),
          onTap: busy ? null : onTap,
        ),
      ),
    );
  }
}
