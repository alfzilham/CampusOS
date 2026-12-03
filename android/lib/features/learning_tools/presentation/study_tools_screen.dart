import "package:material_ui/material_ui.dart";
import "package:go_router/go_router.dart";

import "../../../core/theme/campus_theme.dart";
import "../../../core/widgets/async_panel.dart";
import "../data/study_tool_fixtures.dart";
import "../domain/study_tool.dart";

class StudyToolsScreen extends StatefulWidget {
  const StudyToolsScreen({super.key});

  @override
  State<StudyToolsScreen> createState() => _StudyToolsScreenState();
}

class _StudyToolsScreenState extends State<StudyToolsScreen> {
  final _feedbackController = TextEditingController();
  String? _feedbackError;
  String? _feedbackStatus;

  @override
  void dispose() {
    _feedbackController.dispose();
    super.dispose();
  }

  void _simulateFeedback() {
    final message = _feedbackController.text.trim();
    if (message.length < 5) {
      setState(() {
        _feedbackError = "Tulis masukan minimal 5 karakter.";
        _feedbackStatus = null;
      });
      return;
    }
    setState(() {
      _feedbackError = null;
      _feedbackStatus = "Simulasi selesai. Masukan tidak dikirim atau disimpan.";
    });
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text("Alat belajar")),
    body: studyTools.isEmpty
        ? const EmptyPanel(
            title: "Belum ada alat belajar",
            body: "Pratinjau akan ditambahkan setelah kebijakan penggunaan AI ditetapkan.",
            icon: Icons.auto_awesome_outlined,
          )
        : ListView(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
            children: [
              const _PreviewNotice(),
              const SizedBox(height: 16),
              for (final tool in studyTools) ...[
                _StudyToolCard(tool: tool),
                const SizedBox(height: 8),
              ],
              const SizedBox(height: 16),
              _LiteracyCard(),
              const SizedBox(height: 16),
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text("Masukan", style: Theme.of(context).textTheme.titleLarge),
                      const SizedBox(height: 4),
                      Text(
                        "Simulasi lokal untuk prototipe. Masukan tidak dikirim ke server.",
                        style: TextStyle(color: Theme.of(context).extension<CampusColors>()!.muted),
                      ),
                      const SizedBox(height: 12),
                      TextField(
                        controller: _feedbackController,
                        minLines: 2,
                        maxLines: 4,
                        maxLength: 500,
                        decoration: InputDecoration(
                          labelText: "Alat apa yang paling Anda butuhkan?",
                          border: const OutlineInputBorder(),
                          errorText: _feedbackError,
                        ),
                        onChanged: (_) {
                          if (_feedbackError != null || _feedbackStatus != null) {
                            setState(() {
                              _feedbackError = null;
                              _feedbackStatus = null;
                            });
                          }
                        },
                      ),
                      if (_feedbackStatus case final status?) ...[
                        const SizedBox(height: 4),
                        Semantics(liveRegion: true, child: Text(status)),
                        const SizedBox(height: 8),
                      ],
                      SizedBox(
                        width: double.infinity,
                        height: 48,
                        child: FilledButton(
                          onPressed: _simulateFeedback,
                          child: const Text("Simulasikan masukan"),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
  );
}

class StudyToolScreen extends StatelessWidget {
  const StudyToolScreen({super.key, required this.toolId});

  final String toolId;

  @override
  Widget build(BuildContext context) {
    StudyTool? tool;
    for (final candidate in studyTools) {
      if (candidate.id == toolId) {
        tool = candidate;
        break;
      }
    }
    return Scaffold(
      appBar: AppBar(title: const Text("Alat belajar")),
      body: tool == null
          ? ListView(
              padding: const EdgeInsets.all(16),
              children: [
                const EmptyPanel(
                  title: "Alat tidak ditemukan",
                  body: "Pratinjau ini tidak tersedia.",
                  icon: Icons.search_off_outlined,
                ),
                _BackToToolsButton(),
              ],
            )
          : ListView(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
              children: [
                const _PreviewNotice(),
                const SizedBox(height: 16),
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(20),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Icon(
                              _toolIcon(tool.icon),
                              color: Theme.of(context).colorScheme.primary,
                            ),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Text(
                                tool.title,
                                style: Theme.of(context).textTheme.titleMedium,
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 8),
                        Text(
                          "Contoh Logika Digital · bukan AI",
                          style: TextStyle(
                            color: Theme.of(context).extension<CampusColors>()!.muted,
                          ),
                        ),
                        const SizedBox(height: 20),
                        _StudyToolPreview(tool: tool),
                        const SizedBox(height: 20),
                        _BackToToolsButton(),
                      ],
                    ),
                  ),
                ),
              ],
            ),
    );
  }
}

class _PreviewNotice extends StatelessWidget {
  const _PreviewNotice();

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.all(12),
    decoration: BoxDecoration(
      color: Theme.of(context).colorScheme.secondaryContainer,
      borderRadius: BorderRadius.circular(12),
    ),
    child: const Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(Icons.visibility_outlined, semanticLabel: "Pratinjau statis"),
        SizedBox(width: 8),
        Expanded(
          child: Text(
            "Pratinjau statis tersedia offline. AI belum aktif; materi dan data pribadi tidak dikirim.",
          ),
        ),
      ],
    ),
  );
}

class _StudyToolCard extends StatelessWidget {
  const _StudyToolCard({required this.tool});

  final StudyTool tool;

  @override
  Widget build(BuildContext context) => Card(
    child: ListTile(
      minVerticalPadding: 12,
      leading: CircleAvatar(
        backgroundColor: Theme.of(context).colorScheme.secondaryContainer,
        child: Icon(_toolIcon(tool.icon), semanticLabel: tool.title),
      ),
      title: Text(tool.title),
      subtitle: Padding(
        padding: const EdgeInsets.only(top: 4),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(tool.description),
            const SizedBox(height: 6),
            const Text("Lihat contoh"),
          ],
        ),
      ),
      trailing: const Icon(Icons.chevron_right),
      isThreeLine: true,
      onTap: () => context.push("/app/alat-belajar/${tool.id}"),
    ),
  );
}

class _LiteracyCard extends StatelessWidget {
  const _LiteracyCard();

  @override
  Widget build(BuildContext context) => Card(
    child: Padding(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(Icons.shield_outlined, color: Theme.of(context).colorScheme.primary),
              const SizedBox(width: 8),
              Text("Literasi AI", style: Theme.of(context).textTheme.titleLarge),
            ],
          ),
          const SizedBox(height: 12),
          for (final tip in const [
            "Periksa jawaban AI dengan buku ajar atau catatan dosen.",
            "Jangan memasukkan data pribadi atau materi yang tidak boleh dibagikan.",
            "Cantumkan penggunaan AI sesuai aturan mata kuliah.",
          ]) ...[
            Text("•  $tip"),
            const SizedBox(height: 8),
          ],
        ],
      ),
    ),
  );
}

class _StudyToolPreview extends StatelessWidget {
  const _StudyToolPreview({required this.tool});

  final StudyTool tool;

  @override
  Widget build(BuildContext context) => switch (tool.kind) {
    StudyToolKind.help => const _HelpPreview(),
    StudyToolKind.quiz => const _QuizPreview(),
    StudyToolKind.flashcards => const _FlashcardPreview(),
    StudyToolKind.guide => const _GuidePreview(),
    StudyToolKind.image => const _ImagePreview(),
    StudyToolKind.notebook => const _NotebookPreview(),
  };
}

class _HelpPreview extends StatelessWidget {
  const _HelpPreview();

  @override
  Widget build(BuildContext context) => const Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Align(
        alignment: Alignment.centerRight,
        child: Chip(label: Text("Apa beda rangkaian kombinasional dan sekuensial?")),
      ),
      SizedBox(height: 8),
      Text(
        "Rangkaian kombinasional hanya bergantung pada masukan saat ini. Rangkaian sekuensial juga bergantung pada keadaan sebelumnya karena memiliki memori, misalnya flip-flop.",
      ),
      SizedBox(height: 8),
      Text("Contoh jawaban ditulis tangan, bukan hasil AI."),
    ],
  );
}

class _FlashcardPreview extends StatefulWidget {
  const _FlashcardPreview();

  @override
  State<_FlashcardPreview> createState() => _FlashcardPreviewState();
}

class _FlashcardPreviewState extends State<_FlashcardPreview> {
  var _index = 0;
  var _showAnswer = false;

  void _move(int delta) => setState(() {
    _index += delta;
    _showAnswer = false;
  });

  @override
  Widget build(BuildContext context) {
    final card = studyFlashcards[_index];
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text("Kartu ${_index + 1} dari ${studyFlashcards.length}"),
        const SizedBox(height: 8),
        OutlinedButton(
          onPressed: () => setState(() => _showAnswer = !_showAnswer),
          style: OutlinedButton.styleFrom(minimumSize: const Size.fromHeight(136)),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                _showAnswer
                    ? "Jawaban · ketuk untuk kembali"
                    : "Istilah · ketuk untuk melihat jawaban",
              ),
              const SizedBox(height: 12),
              Text(
                _showAnswer ? card.back : card.front,
                textAlign: TextAlign.center,
                style: Theme.of(context).textTheme.titleLarge,
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            IconButton.filledTonal(
              tooltip: "Kartu sebelumnya",
              onPressed: _index == 0 ? null : () => _move(-1),
              icon: const Icon(Icons.arrow_back),
            ),
            IconButton.filledTonal(
              tooltip: "Kartu berikutnya",
              onPressed: _index == studyFlashcards.length - 1 ? null : () => _move(1),
              icon: const Icon(Icons.arrow_forward),
            ),
          ],
        ),
      ],
    );
  }
}

class _QuizPreview extends StatefulWidget {
  const _QuizPreview();

  @override
  State<_QuizPreview> createState() => _QuizPreviewState();
}

class _QuizPreviewState extends State<_QuizPreview> {
  var _index = 0;
  var _score = 0;
  String? _selected;

  void _reset() => setState(() {
    _index = 0;
    _score = 0;
    _selected = null;
  });

  @override
  Widget build(BuildContext context) {
    if (_index >= studyQuiz.length) {
      return Column(
        children: [
          Text("Skor contoh: $_score dari ${studyQuiz.length}"),
          const SizedBox(height: 12),
          OutlinedButton.icon(
            onPressed: _reset,
            icon: const Icon(Icons.refresh),
            label: const Text("Ulangi kuis contoh"),
          ),
        ],
      );
    }
    final question = studyQuiz[_index];
    final correct = _selected == question.answer;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text("Soal ${_index + 1} dari ${studyQuiz.length}"),
        const SizedBox(height: 8),
        Text(question.prompt, style: Theme.of(context).textTheme.titleMedium),
        const SizedBox(height: 12),
        for (final option in question.options) ...[
          SizedBox(
            height: 48,
            child: OutlinedButton(
              onPressed: _selected != null
                  ? null
                  : () => setState(() {
                      _selected = option;
                      if (option == question.answer) _score++;
                    }),
              child: Align(alignment: Alignment.centerLeft, child: Text(option)),
            ),
          ),
          const SizedBox(height: 8),
        ],
        if (_selected != null) ...[
          Semantics(
            liveRegion: true,
            child: Text(
              correct ? "Benar" : "Belum tepat. Jawaban: ${question.answer}",
              style: TextStyle(
                color: correct
                    ? Theme.of(context).colorScheme.primary
                    : Theme.of(context).colorScheme.error,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
          const SizedBox(height: 4),
          Text(question.explanation),
          const SizedBox(height: 12),
          FilledButton(
            onPressed: () => setState(() {
              _index++;
              _selected = null;
            }),
            child: Text(_index == studyQuiz.length - 1 ? "Lihat skor" : "Soal berikutnya"),
          ),
        ],
      ],
    );
  }
}

class _GuidePreview extends StatelessWidget {
  const _GuidePreview();

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      for (var index = 0; index < studyGuideChapters.length; index++) ...[
        ListTile(
          contentPadding: EdgeInsets.zero,
          leading: CircleAvatar(child: Text("${index + 1}")),
          title: Text(studyGuideChapters[index]),
        ),
        if (index < studyGuideChapters.length - 1) const Divider(height: 1),
      ],
    ],
  );
}

class _ImagePreview extends StatelessWidget {
  const _ImagePreview();

  @override
  Widget build(BuildContext context) => Container(
    width: double.infinity,
    constraints: const BoxConstraints(minHeight: 160),
    decoration: BoxDecoration(
      color: Theme.of(context).colorScheme.surfaceContainerHighest,
      borderRadius: BorderRadius.circular(12),
      border: Border.all(color: Theme.of(context).colorScheme.outline),
    ),
    child: const Column(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        Icon(Icons.image_outlined, size: 40),
        SizedBox(height: 12),
        Padding(
          padding: EdgeInsets.symmetric(horizontal: 16),
          child: Text(
            "Contoh permintaan: Diagram gerbang AND dengan dua masukan",
            textAlign: TextAlign.center,
          ),
        ),
        SizedBox(height: 4),
        Text("Tidak ada gambar yang dibuat di prototipe."),
      ],
    ),
  );
}

class _NotebookPreview extends StatelessWidget {
  const _NotebookPreview();

  @override
  Widget build(BuildContext context) => Column(
    children: [
      for (final note in studyNotebookNotes) ...[
        ListTile(
          contentPadding: EdgeInsets.zero,
          leading: const Icon(Icons.description_outlined),
          title: Text(note),
        ),
        const Divider(height: 1),
      ],
    ],
  );
}

class _BackToToolsButton extends StatelessWidget {
  @override
  Widget build(BuildContext context) => SizedBox(
    width: double.infinity,
    height: 48,
    child: OutlinedButton.icon(
      onPressed: () => context.go("/app/alat-belajar"),
      icon: const Icon(Icons.arrow_back),
      label: const Text("Kembali ke Alat belajar"),
    ),
  );
}

IconData _toolIcon(String name) => switch (name) {
  "Sparkles" => Icons.auto_awesome_outlined,
  "ListChecks" => Icons.fact_check_outlined,
  "Layers" => Icons.style_outlined,
  "BookOpen" => Icons.menu_book_outlined,
  "Image" => Icons.image_outlined,
  "NotebookPen" => Icons.note_alt_outlined,
  _ => Icons.auto_awesome_outlined,
};
