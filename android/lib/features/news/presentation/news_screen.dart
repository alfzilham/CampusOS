import "package:material_ui/material_ui.dart";

import "../../../core/theme/campus_theme.dart";

class NewsScreen extends StatelessWidget {
  const NewsScreen({super.key});

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text("Berita")),
    body: const _NewsUnavailable(),
  );
}

class NewsDetailScreen extends StatelessWidget {
  const NewsDetailScreen({super.key, required this.articleId});

  final String articleId;

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text("Detail berita")),
    body: const _NewsUnavailable(),
  );
}

class _NewsUnavailable extends StatelessWidget {
  const _NewsUnavailable();

  @override
  Widget build(BuildContext context) => Center(
    child: Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(Icons.newspaper_outlined, size: 40, color: Theme.of(context).colorScheme.primary),
          const SizedBox(height: 16),
          Text(
            "Sumber berita resmi belum tersedia",
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.titleLarge,
          ),
          const SizedBox(height: 8),
          Text(
            "Berita kampus akan tersedia setelah API dan kebijakan sumber disetujui.",
            textAlign: TextAlign.center,
            style: TextStyle(color: Theme.of(context).extension<CampusColors>()!.muted),
          ),
        ],
      ),
    ),
  );
}
