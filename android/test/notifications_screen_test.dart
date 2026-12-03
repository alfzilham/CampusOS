import "package:campusos/core/errors/app_error.dart";
import "package:campusos/core/theme/campus_theme.dart";
import "package:campusos/features/auth/presentation/auth_controller.dart";
import "package:campusos/features/notifications/data/notification_repository.dart";
import "package:campusos/features/notifications/domain/campus_notification.dart";
import "package:campusos/features/notifications/presentation/notifications_screen.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:flutter_test/flutter_test.dart";
import "package:material_ui/material_ui.dart";

void main() {
  testWidgets("demo inbox filters unread and marks all as read", (tester) async {
    await tester.pumpWidget(_app(const NotificationsScreen(), demo: true));
    await tester.pumpAndSettle();

    expect(find.text("Tugas baru: Algoritma Dasar"), findsOneWidget);
    expect(find.text("Contoh notifikasi · data fiktif"), findsOneWidget);
    expect(find.text("Belum dibaca (2)"), findsOneWidget);

    await tester.tap(find.text("Belum dibaca (2)"));
    await tester.pumpAndSettle();
    expect(find.text("Tugas baru: Algoritma Dasar"), findsOneWidget);
    expect(find.text("Rekap presensi tersedia"), findsNothing);

    await tester.tap(find.byTooltip("Tandai semua dibaca"));
    await tester.pumpAndSettle();
    expect(find.text("Belum dibaca (0)"), findsOneWidget);
    expect(find.text("Semua notifikasi ditandai dibaca."), findsOneWidget);

    await tester.tap(find.text("Belum dibaca (0)"));
    await tester.pumpAndSettle();
    expect(find.text("Semua sudah dibaca"), findsOneWidget);
    expect(find.text("Lihat semua notifikasi"), findsOneWidget);
  });

  testWidgets("notification inbox text remains readable in light and dark themes", (tester) async {
    for (final theme in [CampusTheme.light(), CampusTheme.dark()]) {
      await tester.pumpWidget(_app(const NotificationsScreen(), demo: true, theme: theme));
      await tester.pumpAndSettle();
      await expectLater(tester, meetsGuideline(textContrastGuideline));
    }
  });

  testWidgets("server inbox displays an empty state and supports mark all read", (tester) async {
    final repository = _FakeNotificationRepository([
      _notification("server-1", read: false, href: null),
    ]);
    await tester.pumpWidget(
      _app(
        const NotificationsScreen(),
        demo: false,
        repository: repository,
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text("Server notification"), findsOneWidget);
    await tester.tap(find.byTooltip("Tandai semua dibaca"));
    await tester.pumpAndSettle();
    expect(repository.markAllCalls, 1);
    expect(find.text("Belum dibaca (0)"), findsOneWidget);
  });

  testWidgets("server inbox shows empty and offline error states", (tester) async {
    await tester.pumpWidget(
      _app(
        const NotificationsScreen(),
        demo: false,
        repository: _FakeNotificationRepository([]),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text("Belum ada notifikasi"), findsOneWidget);

    await tester.pumpWidget(
      _app(
        const NotificationsScreen(),
        demo: false,
        repository: _FakeNotificationRepository([], failLoad: true),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text("Notifikasi belum dapat dimuat"), findsOneWidget);
    expect(find.text("Server sementara tidak tersedia."), findsOneWidget);
  });
}

Widget _app(
  Widget child, {
  required bool demo,
  NotificationRepository? repository,
  ThemeData? theme,
}) => ProviderScope(
  overrides: [
    authControllerProvider.overrideWith(() => _FixedAuthController(demo: demo)),
    if (repository != null) notificationRepositoryProvider.overrideWithValue(repository),
  ],
  child: MaterialApp(
    theme: theme ?? CampusTheme.light(),
    locale: const Locale("id", "ID"),
    supportedLocales: const [Locale("id", "ID")],
    localizationsDelegates: GlobalMaterialLocalizations.delegates,
    home: child,
  ),
);

CampusNotification _notification(String id, {required bool read, required String? href}) =>
    CampusNotification(
      id: id,
      kind: "tugas",
      title: "Server notification",
      body: "Server message.",
      href: href,
      createdAt: DateTime.now().toUtc(),
      read: read,
      readAt: read ? DateTime.now().toUtc() : null,
    );

class _FixedAuthController extends AuthController {
  _FixedAuthController({required this.demo});

  final bool demo;

  @override
  AuthState build() => AuthState(isAuthenticated: true, isDemo: demo);
}

class _FakeNotificationRepository implements NotificationRepository {
  _FakeNotificationRepository(this.items, {this.failLoad = false});

  final List<CampusNotification> items;
  final bool failLoad;
  int markAllCalls = 0;

  @override
  Future<NotificationPage> loadPage(NotificationQuery query) async {
    if (failLoad) throw const AppError("Server sementara tidak tersedia.");
    final selected = query.unreadOnly ? items.where((item) => !item.read).toList() : items;
    return NotificationPage(
      items: selected,
      page: 1,
      total: selected.length,
      totalPages: selected.isEmpty ? 0 : 1,
    );
  }

  @override
  Future<void> markRead(String id, {required bool read}) async {
    final index = items.indexWhere((item) => item.id == id);
    if (index >= 0) items[index] = items[index].copyWith(read: read);
  }

  @override
  Future<int> markAllRead() async {
    markAllCalls++;
    for (var index = 0; index < items.length; index++) {
      items[index] = items[index].copyWith(read: true);
    }
    return items.length;
  }
}
