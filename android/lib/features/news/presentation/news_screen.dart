import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:go_router/go_router.dart";
import "package:intl/intl.dart";

import "../../../core/theme/campus_theme.dart";
import "../../../core/widgets/async_panel.dart";
import "../../academic/presentation/academic_async.dart";
import "../data/news_repository.dart";
import "../domain/news_models.dart";

class NewsScreen extends ConsumerStatefulWidget {
  const NewsScreen({super.key});

  @override
  ConsumerState<NewsScreen> createState() => _NewsScreenState();
}

class _NewsScreenState extends ConsumerState<NewsScreen> {
  final _searchController = TextEditingController();
  String _query = "";

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final newsQuery = NewsQuery(q: _query);
    final value = ref.watch(newsListProvider(newsQuery));
    return Scaffold(
      appBar: AppBar(title: const Text("Berita")),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
            child: TextField(
              controller: _searchController,
              onChanged: (value) => setState(() => _query = value.trim()),
              decoration: InputDecoration(
                labelText: "Cari berita",
                prefixIcon: const Icon(Icons.search),
                suffixIcon: _query.isEmpty
                    ? null
                    : IconButton(
                        tooltip: "Hapus pencarian",
                        onPressed: () {
                          _searchController.clear();
                          setState(() => _query = "");
                        },
                        icon: const Icon(Icons.close),
                      ),
                border: const OutlineInputBorder(),
              ),
            ),
          ),
          Expanded(
            child: academicAsync(
              value: value,
              onRetry: () => ref.invalidate(newsListProvider(newsQuery)),
              errorTitle: "Berita belum dapat dimuat",
              isEmpty: (items) => items.isEmpty,
              empty: const EmptyPanel(
                title: "Belum ada berita",
                body: "Berita kampus yang sudah dipublikasikan akan muncul di sini.",
                icon: Icons.newspaper_outlined,
              ),
              builder: (items) => RefreshIndicator(
                onRefresh: () async => ref.invalidate(newsListProvider(newsQuery)),
                child: ListView(
                  padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
                  children: [
                    for (final article in items) ...[
                      _NewsCard(article: article),
                      const SizedBox(height: 8),
                    ],
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _NewsCard extends StatelessWidget {
  const _NewsCard({required this.article});

  final NewsSummary article;

  @override
  Widget build(BuildContext context) {
    final muted = Theme.of(context).extension<CampusColors>()!.muted;
    return Card(
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () => context.push("/app/berita/${Uri.encodeComponent(article.slug)}"),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Chip(
                    label: Text(_categoryLabel(article.category)),
                    visualDensity: VisualDensity.compact,
                  ),
                  const Spacer(),
                  if (article.publishedAt case final published?)
                    Text(
                      DateFormat("d MMM y", "id_ID").format(published.toLocal()),
                      style: TextStyle(color: muted),
                    ),
                ],
              ),
              const SizedBox(height: 8),
              Text(article.title, style: Theme.of(context).textTheme.titleMedium),
              const SizedBox(height: 4),
              Text(article.summary, maxLines: 3, overflow: TextOverflow.ellipsis),
            ],
          ),
        ),
      ),
    );
  }
}

class NewsDetailScreen extends ConsumerWidget {
  const NewsDetailScreen({super.key, required this.slug});

  final String slug;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final value = ref.watch(newsArticleProvider(slug));
    final muted = Theme.of(context).extension<CampusColors>()!.muted;
    return Scaffold(
      appBar: AppBar(title: const Text("Berita")),
      body: academicAsync(
        value: value,
        onRetry: () => ref.invalidate(newsArticleProvider(slug)),
        errorTitle: "Berita belum dapat dimuat",
        notFound: const EmptyPanel(
          title: "Berita tidak ditemukan",
          body: "Artikel ini tidak ada atau belum dipublikasikan.",
          icon: Icons.newspaper_outlined,
        ),
        builder: (article) => ListView(
          padding: const EdgeInsets.fromLTRB(20, 16, 20, 28),
          children: [
            Chip(
              label: Text(_categoryLabel(article.category)),
              visualDensity: VisualDensity.compact,
            ),
            const SizedBox(height: 8),
            Semantics(
              header: true,
              child: Text(article.title, style: Theme.of(context).textTheme.headlineSmall),
            ),
            const SizedBox(height: 4),
            if (article.publishedAt case final published?)
              Text(
                DateFormat("d MMMM y", "id_ID").format(published.toLocal()),
                style: TextStyle(color: muted),
              ),
            const SizedBox(height: 16),
            Text(article.summary, style: Theme.of(context).textTheme.titleMedium),
            const SizedBox(height: 16),
            for (final paragraph in article.body.split(RegExp(r"\n\s*\n")))
              if (paragraph.trim().isNotEmpty) ...[
                Text(paragraph.trim()),
                const SizedBox(height: 12),
              ],
          ],
        ),
      ),
    );
  }
}

String _categoryLabel(String category) => switch (category) {
  "kampus" => "Kampus",
  "akademik" => "Akademik",
  "kemahasiswaan" => "Kemahasiswaan",
  "beasiswa" => "Beasiswa",
  _ => "Lainnya",
};
