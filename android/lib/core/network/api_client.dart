import "package:dio/dio.dart";

import "../config/app_config.dart";
import "../errors/app_error.dart";
import "../../features/auth/data/auth_service.dart";
import "../../features/home/domain/campus_models.dart";
import "../../features/classes/domain/campus_class.dart";
import "../../features/schedule/domain/schedule_models.dart";
import "../../features/notifications/domain/campus_notification.dart";
import "../../features/academic/domain/academic_module.dart";
import "../../features/academic/domain/academic_records.dart";
import "../../features/chat/domain/chat_models.dart";
import "../../features/media/domain/media_models.dart";
import "../../features/news/domain/news_models.dart";

class ApiClient {
  ApiClient({required this._dio});

  final Dio _dio;

  Future<Profile> getProfile() async =>
      Profile.fromJson(_dataMap(await _dio.get<Object?>("/me").orAppError()));

  Future<List<CampusTask>> getTasks({int limit = 20}) async {
    final body = await _dio.get<Object?>("/tasks", queryParameters: {"limit": limit}).orAppError();
    final data = _data(body.data);
    if (data is! List) throw const AppError("Format daftar tugas tidak sesuai kontrak API.");
    return data.map((item) => CampusTask.fromJson(_map(item))).toList(growable: false);
  }

  Future<Map<String, Object?>> getTaskPage({
    required int page,
    required int limit,
    String? status,
  }) async {
    final query = <String, Object?>{"page": page, "limit": limit};
    if (status case final String currentStatus) query["status"] = currentStatus;
    final response = await _dio
        .get<Object?>(
          "/tasks",
          queryParameters: query,
        )
        .orAppError();
    return _map(response.data);
  }

  Future<CampusTask> getTask(String taskId) async => CampusTask.fromJson(
    _dataMap(await _dio.get<Object?>("/tasks/$taskId").orAppError()),
  );

  Future<CampusClassPage> getClassPage({
    required bool archived,
    int page = 1,
    int limit = 100,
  }) async {
    final response = await _dio
        .get<Object?>(
          "/classes",
          queryParameters: {"page": page, "limit": limit, "archived": archived},
        )
        .orAppError();
    return CampusClassPage.fromEnvelope(_map(response.data));
  }

  Future<CampusClass> getClass(String classId) async => CampusClass.fromJson(
    _dataMap(
      await _dio.get<Object?>("/classes/${Uri.encodeComponent(classId)}").orAppError(),
    ),
  );

  Future<List<ScheduleEvent>> getScheduleEvents({
    required DateTime from,
    required DateTime to,
    int page = 1,
    int limit = 100,
  }) async {
    final response = await _dio
        .get<Object?>(
          "/schedule/events",
          queryParameters: {
            "from": from.toUtc().toIso8601String(),
            "to": to.toUtc().toIso8601String(),
            "page": page,
            "limit": limit,
          },
        )
        .orAppError();
    return _dataList(response.data).map(ScheduleEvent.fromJson).toList(growable: false);
  }

  Future<List<ScheduleTerm>> getScheduleTerms({int page = 1, int limit = 100}) async {
    final response = await _dio
        .get<Object?>(
          "/schedule/terms",
          queryParameters: {"page": page, "limit": limit},
        )
        .orAppError();
    return _dataList(response.data).map(ScheduleTerm.fromJson).toList(growable: false);
  }

  Future<List<ScheduleCourse>> getScheduleCourses(
    String termId, {
    int page = 1,
    int limit = 100,
  }) async {
    final response = await _dio
        .get<Object?>(
          "/schedule/courses",
          queryParameters: {"termId": termId, "page": page, "limit": limit},
        )
        .orAppError();
    return _dataList(response.data).map(ScheduleCourse.fromJson).toList(growable: false);
  }

  Future<Map<String, Object?>> getNotificationPage({
    required int page,
    required int limit,
    required bool unreadOnly,
  }) async {
    final response = await _dio
        .get<Object?>(
          "/notifications",
          queryParameters: {"page": page, "limit": limit, "unreadOnly": unreadOnly},
        )
        .orAppError();
    return _map(response.data);
  }

  Future<NotificationReadState> updateNotificationReadState(
    String id, {
    required bool read,
  }) async {
    final response = await _dio
        .patch<Object?>(
          "/notifications/${Uri.encodeComponent(id)}",
          data: {"read": read},
        )
        .orAppError();
    return NotificationReadState.fromJson(_map(_data(response.data)));
  }

  Future<int> markAllNotificationsRead() async {
    final response = await _dio.post<Object?>("/notifications/read-all").orAppError();
    final data = _map(_data(response.data));
    final updated = data["updated"];
    if (updated is! int || updated < 0) {
      throw const AppError("Status pembaruan notifikasi tidak sesuai kontrak API.");
    }
    return updated;
  }

  Future<AcademicModulePage> getAcademicModulePage({int page = 1, int limit = 100}) async {
    final response = await _dio
        .get<Object?>(
          "/academic/modules",
          queryParameters: {"page": page, "limit": limit},
        )
        .orAppError();
    return AcademicModulePage.fromEnvelope(_map(response.data));
  }

  Future<AcademicModule> getAcademicModule(String slug) async => AcademicModule.fromJson(
    _dataMap(
      await _dio.get<Object?>("/academic/modules/${Uri.encodeComponent(slug)}").orAppError(),
    ),
  );

  Future<StudentCard> getStudentCard() async => StudentCard.fromJson(
    _dataMap(await _dio.get<Object?>("/me/student-card").orAppError()),
  );

  Future<Krs> getKrs({String? semesterId}) async => Krs.fromJson(
    _dataMap(
      await _dio
          .get<Object?>(
            "/academic/enrollments",
            queryParameters: {"semesterId": ?semesterId},
          )
          .orAppError(),
    ),
  );

  Future<Khs> getKhs({String? semesterId}) async => Khs.fromJson(
    _dataMap(
      await _dio
          .get<Object?>(
            "/academic/grades",
            queryParameters: {"semesterId": ?semesterId},
          )
          .orAppError(),
    ),
  );

  Future<FinanceData> getFinance({int page = 1, int limit = 20, String? status}) async =>
      FinanceData.fromJson(
        _dataMap(
          await _dio
              .get<Object?>(
                "/me/finance",
                queryParameters: {
                  "page": page,
                  "limit": limit,
                  "status": ?status,
                },
              )
              .orAppError(),
        ),
      );

  Future<RpsDocument?> getRps(String offeringId) async => _nullableData(
    await _dio
        .get<Object?>("/academic/offerings/${Uri.encodeComponent(offeringId)}/rps")
        .orAppError(),
    RpsDocument.fromJson,
  );

  Future<CourseContract?> getCourseContract(String offeringId) async => _nullableData(
    await _dio
        .get<Object?>("/academic/offerings/${Uri.encodeComponent(offeringId)}/contract")
        .orAppError(),
    CourseContract.fromJson,
  );

  Future<List<AcademicCalendarEvent>> getAcademicCalendar({
    String? from,
    String? to,
    String? semesterId,
  }) async {
    final response = await _dio
        .get<Object?>(
          "/academic/calendar",
          queryParameters: {
            "from": ?from,
            "to": ?to,
            "semesterId": ?semesterId,
          },
        )
        .orAppError();
    return _dataList(response.data).map(AcademicCalendarEvent.fromJson).toList(growable: false);
  }

  Future<List<Consultation>> getConsultations() async {
    final response = await _dio.get<Object?>("/academic/consultations").orAppError();
    return _dataList(response.data).map(Consultation.fromJson).toList(growable: false);
  }

  Future<FinalProject?> getFinalProject() async => _nullableData(
    await _dio.get<Object?>("/academic/final-project").orAppError(),
    FinalProject.fromJson,
  );

  Future<List<AttendanceSummary>> getAttendance({String? offeringId}) async {
    final response = await _dio
        .get<Object?>(
          "/academic/attendance",
          queryParameters: {"offeringId": ?offeringId},
        )
        .orAppError();
    return _dataList(response.data).map(AttendanceSummary.fromJson).toList(growable: false);
  }

  Future<CheckInResult> checkInAttendance(String token) async => CheckInResult.fromJson(
    _dataMap(
      await _dio
          .post<Object?>("/academic/attendance/check-in", data: {"token": token})
          .orAppError(),
    ),
  );

  static T? _nullableData<T>(
    Response<Object?> response,
    T Function(Map<String, Object?>) parse,
  ) {
    final data = _data(response.data);
    return data == null ? null : parse(_map(data));
  }

  Future<List<NewsSummary>> getNews({
    int page = 1,
    int limit = 20,
    String? category,
    String? q,
  }) async {
    final response = await _dio
        .get<Object?>(
          "/news",
          queryParameters: {
            "page": page,
            "limit": limit,
            "category": ?category,
            "q": ?q,
          },
        )
        .orAppError();
    return _dataList(response.data).map(NewsSummary.fromJson).toList(growable: false);
  }

  Future<NewsArticle> getNewsArticle(String slug) async => NewsArticle.fromJson(
    _dataMap(
      await _dio.get<Object?>("/news/${Uri.encodeComponent(slug)}").orAppError(),
    ),
  );

  Future<List<Conversation>> getConversations() async {
    final response = await _dio.get<Object?>("/chat/conversations").orAppError();
    return _dataList(response.data).map(Conversation.fromJson).toList(growable: false);
  }

  Future<List<ChatMessage>> getChatMessages(
    String conversationId, {
    int? after,
    int? before,
    int limit = 50,
  }) async {
    final response = await _dio
        .get<Object?>(
          "/chat/conversations/${Uri.encodeComponent(conversationId)}/messages",
          queryParameters: {
            "after": ?after,
            "before": ?before,
            "limit": limit,
          },
        )
        .orAppError();
    return _dataList(response.data).map(ChatMessage.fromJson).toList(growable: false);
  }

  Future<List<ChatPerson>> getChatPeople({String? q, int limit = 20}) async {
    final response = await _dio
        .get<Object?>(
          "/chat/people",
          queryParameters: {"q": ?q, "limit": limit},
        )
        .orAppError();
    return _dataList(response.data).map(ChatPerson.fromJson).toList(growable: false);
  }

  Future<List<MediaFile>> getMedia({
    int page = 1,
    int limit = 20,
    String? purpose,
    String? q,
  }) async {
    final response = await _dio
        .get<Object?>(
          "/media",
          queryParameters: {
            "page": page,
            "limit": limit,
            "purpose": ?purpose,
            "q": ?q,
          },
        )
        .orAppError();
    return _dataList(response.data).map(MediaFile.fromJson).toList(growable: false);
  }

  Future<MediaDownload> getMediaUrl(String mediaId) async => MediaDownload.fromJson(
    _dataMap(
      await _dio.get<Object?>("/media/${Uri.encodeComponent(mediaId)}/url").orAppError(),
    ),
  );

  Future<List<ClassOfferingSummary>> getOfferings({
    int page = 1,
    int limit = 20,
    String? semesterId,
    String? q,
  }) async {
    final response = await _dio
        .get<Object?>(
          "/academic/offerings",
          queryParameters: {
            "page": page,
            "limit": limit,
            "semesterId": ?semesterId,
            "q": ?q,
          },
        )
        .orAppError();
    return _dataList(response.data).map(ClassOfferingSummary.fromJson).toList(growable: false);
  }

  Future<ChatMessage> sendChatMessage(
    String conversationId,
    String body, {
    String? attachmentId,
  }) async => ChatMessage.fromJson(
    _dataMap(
      await _dio
          .post<Object?>(
            "/chat/conversations/${Uri.encodeComponent(conversationId)}/messages",
            data: {"body": body, "attachmentId": ?attachmentId},
          )
          .orAppError(),
    ),
  );

  Future<void> markChatRead(String conversationId, {int? upToSeq}) async {
    await _dio
        .post<Object?>(
          "/chat/conversations/${Uri.encodeComponent(conversationId)}/read",
          data: {"upToSeq": ?upToSeq},
        )
        .orAppError();
  }

  Future<MediaFile> uploadMedia({
    required String filename,
    required List<int> bytes,
    required String contentType,
    String purpose = "general",
  }) async {
    final form = FormData.fromMap({
      "purpose": purpose,
      "file": MultipartFile.fromBytes(
        bytes,
        filename: filename,
        contentType: DioMediaType.parse(contentType),
      ),
    });
    return MediaFile.fromJson(
      _dataMap(await _dio.post<Object?>("/media", data: form).orAppError()),
    );
  }

  Future<Enrollment> joinClass({String? joinCode, String? offeringId}) async => Enrollment.fromJson(
    _dataMap(
      await _dio
          .post<Object?>(
            "/academic/enrollments",
            data: {"joinCode": ?joinCode, "offeringId": ?offeringId},
          )
          .orAppError(),
    ),
  );

  static Object? _data(Object? payload) {
    if (payload is! Map) throw const AppError("Respons server tidak sesuai kontrak API.");
    final error = payload["error"];
    if (error is Map) {
      throw AppError("${error["message"] ?? "Permintaan gagal."}", code: error["code"]?.toString());
    }
    return payload["data"];
  }

  static Map<String, Object?> _dataMap(Response<Object?> response) => _map(_data(response.data));

  static List<Map<String, Object?>> _dataList(Object? payload) {
    final data = _data(payload);
    if (data is! List) throw const AppError("Format daftar data tidak sesuai kontrak API.");
    return data.map(_map).toList(growable: false);
  }

  static Map<String, Object?> _map(Object? value) {
    if (value is! Map) throw const AppError("Record server tidak sesuai kontrak API.");
    return value.map((key, item) => MapEntry(key.toString(), item));
  }
}

class CampusAuthInterceptor extends QueuedInterceptorsWrapper {
  CampusAuthInterceptor({required this.dio, required this.authService});

  final Dio dio;
  final AuthService authService;

  @override
  Future<void> onRequest(RequestOptions options, RequestInterceptorHandler handler) async {
    final token = await authService.accessToken();
    if (token != null) options.headers["Authorization"] = "Bearer $token";
    handler.next(options);
  }

  @override
  Future<void> onError(DioException err, ErrorInterceptorHandler handler) async {
    if (err.response?.statusCode != 401 || err.requestOptions.extra["authRetry"] == true) {
      handler.next(err);
      return;
    }
    final token = await authService.accessToken(forceRefresh: true);
    if (token == null) {
      handler.next(err);
      return;
    }
    final request = err.requestOptions;
    request.extra["authRetry"] = true;
    request.headers["Authorization"] = "Bearer $token";
    try {
      handler.resolve(await dio.fetch<Object?>(request));
    } on DioException catch (retryError) {
      handler.next(retryError);
    }
  }
}

Dio createCampusDio(AuthService authService) {
  final dio = Dio(
    BaseOptions(
      baseUrl: "${AppConfig.apiBaseUrl}/api/v1",
      connectTimeout: const Duration(seconds: 10),
      receiveTimeout: const Duration(seconds: 15),
      headers: const {"Accept": "application/json"},
    ),
  );
  dio.interceptors.add(CampusAuthInterceptor(dio: dio, authService: authService));
  return dio;
}

extension _DioAppError<T> on Future<Response<T>> {
  Future<Response<T>> orAppError() async {
    try {
      return await this;
    } on DioException catch (error) {
      throw AppError.fromDio(error);
    }
  }
}
