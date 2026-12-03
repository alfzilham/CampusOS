enum AssistantPresence { present, absent, upcoming }

class AssistantLabCourse {
  const AssistantLabCourse({required this.code, required this.title, required this.meetings});

  final String code;
  final String title;
  final List<AssistantPresence> meetings;

  int get presentCount => meetings.where((state) => state == AssistantPresence.present).length;
}

const assistantLabCourses = [
  AssistantLabCourse(
    code: "IF103P",
    title: "Praktikum Logika Digital",
    meetings: [
      AssistantPresence.present,
      AssistantPresence.present,
      AssistantPresence.present,
      AssistantPresence.present,
      AssistantPresence.present,
      AssistantPresence.present,
      AssistantPresence.absent,
      AssistantPresence.upcoming,
    ],
  ),
  AssistantLabCourse(
    code: "IF101P",
    title: "Praktikum Pemrograman Dasar",
    meetings: [
      AssistantPresence.present,
      AssistantPresence.present,
      AssistantPresence.present,
      AssistantPresence.present,
      AssistantPresence.present,
      AssistantPresence.upcoming,
      AssistantPresence.upcoming,
      AssistantPresence.upcoming,
    ],
  ),
];
