enum StudyToolKind { help, quiz, flashcards, guide, image, notebook }

class StudyTool {
  const StudyTool({
    required this.id,
    required this.title,
    required this.description,
    required this.icon,
    required this.kind,
  });

  final String id;
  final String title;
  final String description;
  final String icon;
  final StudyToolKind kind;
}

class StudyFlashcard {
  const StudyFlashcard({required this.front, required this.back});

  final String front;
  final String back;
}

class StudyQuizQuestion {
  const StudyQuizQuestion({
    required this.prompt,
    required this.options,
    required this.answer,
    required this.explanation,
  });

  final String prompt;
  final List<String> options;
  final String answer;
  final String explanation;
}
