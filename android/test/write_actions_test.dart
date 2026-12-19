import "package:campusos/core/errors/app_error.dart";
import "package:campusos/core/network/api_client.dart";
import "package:campusos/core/theme/campus_theme.dart";
import "package:campusos/features/academic/data/academic_records_repository.dart";
import "package:campusos/features/academic/domain/academic_records.dart";
import "package:campusos/features/academic/presentation/attendance_screen.dart";
import "package:campusos/features/auth/presentation/auth_controller.dart";
import "package:campusos/features/chat/data/chat_repository.dart";
import "package:campusos/features/chat/domain/chat_models.dart";
import "package:campusos/features/chat/presentation/chat_thread_screen.dart";
import "package:campusos/features/explore/data/explore_repository.dart";
import "package:campusos/features/explore/presentation/explore_screen.dart";
import "package:campusos/features/home/domain/campus_models.dart";
import "package:campusos/features/media/data/file_pick.dart";
import "package:campusos/features/media/data/media_repository.dart";
import "package:campusos/features/media/domain/media_models.dart";
import "package:campusos/features/media/presentation/media_screen.dart";
import "package:dio/dio.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:flutter_riverpod/misc.dart" show Override;
import "package:flutter_test/flutter_test.dart";
import "package:intl/date_symbol_data_local.dart";
import "package:material_ui/material_ui.dart";

ApiClient _dummyApi() => ApiClient(dio: Dio());

class _WriteAuthController extends AuthController {
  _WriteAuthController({this.missing = false});

  final bool missing;

  @override
  AuthState build() => AuthState(isAuthenticated: true, missingWriteScope: missing);
}

class _FakeCheckIn extends AttendanceCheckIn {
  _FakeCheckIn({this.error}) : super(_dummyApi());

  final Object? error;
  final tokens = <String>[];

  @override
  Future<CheckInResult> submit(String token) async {
    tokens.add(token);
    if (error case final value?) throw value;
    return CheckInResult(
      sessionId: "session-1",
      offeringId: "offering-1",
      status: "present",
      alreadyChecked: false,
      markedAt: DateTime.utc(2026, 12, 1),
    );
  }
}

class _FakeChatActions extends ChatActions {
  _FakeChatActions() : super(_dummyApi());

  final sent = <String>[];
  final read = <int?>[];

  @override
  Future<ChatMessage> send(String conversationId, String body) async {
    sent.add(body);
    return ChatMessage(
      id: "m2",
      seq: 2,
      conversationId: conversationId,
      senderId: "u1",
      senderName: "Mahasiswa Uji",
      body: body,
      hidden: false,
      createdAt: DateTime.utc(2026, 12, 1),
    );
  }

  @override
  Future<void> markRead(String conversationId, {int? upToSeq}) async {
    read.add(upToSeq);
  }
}

class _FakeFilePicker implements FilePickerGateway {
  @override
  Future<PickedFile?> pick() async =>
      const PickedFile(name: "catatan.txt", bytes: [1, 2, 3], contentType: "text/plain");
}

class _FakeMediaRepository extends MediaRepository {
  _FakeMediaRepository() : super(_dummyApi());

  PickedFile? uploaded;

  @override
  Future<MediaFile> upload(PickedFile file) async {
    uploaded = file;
    return MediaFile(
      id: "md1",
      name: file.name,
      contentType: file.contentType!,
      size: file.bytes.length,
      purpose: "general",
      createdAt: DateTime.utc(2026, 12, 1),
    );
  }
}

class _FakeExploreRepository extends ExploreRepository {
  _FakeExploreRepository() : super(_dummyApi());

  String? code;

  @override
  Future<Enrollment> join(String joinCode) async {
    code = joinCode;
    return Enrollment(
      id: "enrollment-1",
      status: "enrolled",
      enrolledAt: DateTime.utc(2026, 12, 1),
      offering: const ClassOfferingSummary(
        id: "offering-1",
        semesterId: "semester-2026-1",
        code: "IF101",
        title: "Pemrograman Dasar",
        section: "A",
        sks: 3,
        lecturerName: null,
        room: null,
        enrolledCount: 1,
        archived: false,
      ),
    );
  }
}

Widget _app(Widget home, List<Override> overrides, {bool missing = false}) => ProviderScope(
  overrides: [
    authControllerProvider.overrideWith(() => _WriteAuthController(missing: missing)),
    ...overrides,
  ],
  child: MaterialApp(
    theme: CampusTheme.light(),
    locale: const Locale("id", "ID"),
    supportedLocales: const [Locale("id", "ID")],
    localizationsDelegates: GlobalMaterialLocalizations.delegates,
    home: home,
  ),
);

final _attendance = AttendanceSummary(
  offeringId: "offering-1",
  offeringCode: "IF101",
  offeringTitle: "Pemrograman Dasar",
  sessionsHeld: 1,
  present: 1,
  permitted: 0,
  sick: 0,
  absent: 0,
  percentage: 100,
  records: const [],
);

final _offering = const ClassOfferingSummary(
  id: "offering-1",
  semesterId: "semester-2026-1",
  code: "IF101",
  title: "Pemrograman Dasar",
  section: "A",
  sks: 3,
  lecturerName: null,
  room: null,
  enrolledCount: 1,
  archived: false,
);

void main() {
  setUpAll(() => initializeDateFormatting("id_ID"));

  testWidgets("attendance check-in submits the token from the QR link", (tester) async {
    final checkIn = _FakeCheckIn();
    await tester.pumpWidget(
      _app(const AttendanceScreen(), [
        attendanceSummaryProvider.overrideWith((ref) async => [_attendance]),
        attendanceCheckInProvider.overrideWithValue(checkIn),
      ]),
    );
    await tester.pumpAndSettle();

    await tester.enterText(find.byType(TextField), "https://campus.test/app/absensi#t=token-123");
    await tester.pump();
    await tester.tap(find.text("Check-in"));
    await tester.pumpAndSettle();

    expect(checkIn.tokens, ["token-123"]);
    expect(find.textContaining("Check-in berhasil"), findsOneWidget);
  });

  testWidgets("attendance rate limiting shows a friendly message", (tester) async {
    final checkIn = _FakeCheckIn(
      error: const AppError(
        "Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.",
        code: "RATE_LIMITED",
        retryAfter: Duration(seconds: 20),
      ),
    );
    await tester.pumpWidget(
      _app(const AttendanceScreen(), [
        attendanceSummaryProvider.overrideWith((ref) async => [_attendance]),
        attendanceCheckInProvider.overrideWithValue(checkIn),
      ]),
    );
    await tester.pumpAndSettle();

    await tester.enterText(find.byType(TextField), "token-123");
    await tester.pump();
    await tester.tap(find.text("Check-in"));
    await tester.pumpAndSettle();

    expect(find.text("Terlalu banyak permintaan. Coba lagi dalam 20 detik."), findsOneWidget);
  });

  testWidgets("attendance check-in is disabled for a session without the scope", (tester) async {
    await tester.pumpWidget(
      _app(
        const AttendanceScreen(),
        [
          attendanceSummaryProvider.overrideWith((ref) async => [_attendance]),
          attendanceCheckInProvider.overrideWithValue(_FakeCheckIn()),
        ],
        missing: true,
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text("Check-in belum aktif"), findsOneWidget);
    expect(find.textContaining("Masuk lagi"), findsOneWidget);
  });

  testWidgets("attendance keeps the check-in card visible without history", (tester) async {
    await tester.pumpWidget(
      _app(const AttendanceScreen(), [
        attendanceSummaryProvider.overrideWith((ref) async => []),
      ]),
    );
    await tester.pumpAndSettle();

    expect(find.text("Check-in QR"), findsOneWidget);
    expect(find.text("Belum ada ringkasan presensi"), findsOneWidget);
    expect(find.byType(TextField), findsOneWidget);
  });

  testWidgets("chat sends a message and marks the conversation read", (tester) async {
    final actions = _FakeChatActions();
    await tester.pumpWidget(
      _app(const ChatThreadScreen(conversationId: "c1"), [
        currentProfileProvider.overrideWith(
          (ref) async => const Profile(
            id: "u1",
            name: "Mahasiswa Uji",
            email: "uji@kampus.ac.id",
            role: "student",
          ),
        ),
        chatMessagesProvider.overrideWith(
          (ref, id) async => [
            ChatMessage(
              id: "m1",
              seq: 1,
              conversationId: id,
              senderId: "u2",
              senderName: "Teman",
              body: "Halo",
              hidden: false,
              createdAt: DateTime.utc(2026, 12, 1),
            ),
          ],
        ),
        chatActionsProvider.overrideWithValue(actions),
      ]),
    );
    await tester.pumpAndSettle();

    await tester.enterText(find.byType(TextField), "Pesan uji");
    await tester.tap(find.byTooltip("Kirim pesan"));
    await tester.pumpAndSettle();

    expect(actions.sent, ["Pesan uji"]);
    expect(actions.read, [1]);

    await tester.pumpWidget(const SizedBox());
    await tester.pump();
  });

  testWidgets("media upload picks a file and refreshes the list", (tester) async {
    final repository = _FakeMediaRepository();
    await tester.pumpWidget(
      _app(const MediaScreen(), [
        mediaListProvider.overrideWith((ref) async => []),
        filePickerProvider.overrideWithValue(_FakeFilePicker()),
        mediaRepositoryProvider.overrideWithValue(repository),
      ]),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.text("Pilih berkas"));
    await tester.pumpAndSettle();

    expect(repository.uploaded?.name, "catatan.txt");
    expect(find.textContaining("berhasil diunggah"), findsOneWidget);
  });

  testWidgets("explore joins a class by code", (tester) async {
    final repository = _FakeExploreRepository();
    await tester.pumpWidget(
      _app(const ExploreScreen(), [
        exploreOfferingsProvider.overrideWith((ref, query) async => [_offering]),
        exploreRepositoryProvider.overrideWithValue(repository),
      ]),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.text("Gabung dengan kode"));
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField).last, "ABC123");
    await tester.tap(find.widgetWithText(FilledButton, "Gabung"));
    await tester.pumpAndSettle();

    expect(repository.code, "ABC123");
    expect(find.textContaining("Berhasil bergabung"), findsOneWidget);
  });
}
