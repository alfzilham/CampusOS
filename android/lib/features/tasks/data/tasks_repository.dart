import "package:flutter_riverpod/flutter_riverpod.dart";

import "../../../core/network/api_client.dart";
import "../../../core/providers.dart";
import "../../home/domain/campus_models.dart";
import "../domain/task_page.dart";

class TaskQuery {
  const TaskQuery({required this.page, this.status});

  final int page;
  final String? status;

  @override
  bool operator ==(Object other) =>
      other is TaskQuery && other.page == page && other.status == status;

  @override
  int get hashCode => Object.hash(page, status);
}

final taskPageProvider = FutureProvider.family<TaskPage, TaskQuery>(
  (ref, query) => ref.watch(tasksRepositoryProvider).loadPage(query),
);

final taskDetailProvider = FutureProvider.family<CampusTask, String>(
  (ref, taskId) => ref.watch(tasksRepositoryProvider).loadDetail(taskId),
);

final tasksRepositoryProvider = Provider<TasksRepository>(
  (ref) => TasksRepository(ref.watch(apiClientProvider)),
);

class TasksRepository {
  TasksRepository(this._apiClient);

  final ApiClient _apiClient;

  Future<TaskPage> loadPage(TaskQuery query) async => TaskPage.fromEnvelope(
    await _apiClient.getTaskPage(page: query.page, limit: 20, status: query.status),
  );

  Future<CampusTask> loadDetail(String id) => _apiClient.getTask(id);
}
