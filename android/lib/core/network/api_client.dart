import "package:dio/dio.dart";

import "../config/app_config.dart";
import "../errors/app_error.dart";
import "../../features/auth/data/auth_service.dart";
import "../../features/home/domain/campus_models.dart";

class ApiClient {
  ApiClient({required this._dio});

  final Dio _dio;

  Future<Profile> getProfile() async => Profile.fromJson(_dataMap(await _dio.get<Object?>("/me")));

  Future<List<CampusTask>> getTasks({int limit = 20}) async {
    final body = await _dio.get<Object?>("/tasks", queryParameters: {"limit": limit});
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
    final response = await _dio.get<Object?>(
      "/tasks",
      queryParameters: query,
    );
    return _map(response.data);
  }

  Future<CampusTask> getTask(String taskId) async =>
      CampusTask.fromJson(_dataMap(await _dio.get<Object?>("/tasks/$taskId")));

  static Object? _data(Object? payload) {
    if (payload is! Map) throw const AppError("Respons server tidak sesuai kontrak API.");
    final error = payload["error"];
    if (error is Map) {
      throw AppError("${error["message"] ?? "Permintaan gagal."}", code: error["code"]?.toString());
    }
    return payload["data"];
  }

  static Map<String, Object?> _dataMap(Response<Object?> response) => _map(_data(response.data));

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
