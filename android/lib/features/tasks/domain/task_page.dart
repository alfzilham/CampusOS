import "../../home/domain/campus_models.dart";

class TaskPage {
  const TaskPage({required this.tasks, required this.pagination});

  final List<CampusTask> tasks;
  final TaskPagination pagination;

  factory TaskPage.fromEnvelope(Map<String, Object?> envelope) {
    final data = envelope["data"];
    final meta = envelope["meta"];
    if (data is! List || meta is! Map) throw const FormatException("Task page envelope invalid.");
    final pagination = meta["pagination"];
    if (pagination is! Map) throw const FormatException("Task pagination missing.");
    final values = pagination.map((key, value) => MapEntry(key.toString(), value));
    return TaskPage(
      tasks: data
          .map((item) {
            if (item is! Map) throw const FormatException("Task record invalid.");
            return CampusTask.fromJson(item.map((key, value) => MapEntry(key.toString(), value)));
          })
          .toList(growable: false),
      pagination: TaskPagination(
        page: values["page"] as int,
        limit: values["limit"] as int,
        total: values["total"] as int,
        totalPages: values["totalPages"] as int,
      ),
    );
  }
}

class TaskPagination {
  const TaskPagination({
    required this.page,
    required this.limit,
    required this.total,
    required this.totalPages,
  });

  final int page;
  final int limit;
  final int total;
  final int totalPages;
}
