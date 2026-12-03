import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:go_router/go_router.dart";
import "package:intl/intl.dart";

import "../../../core/config/campus_datetime.dart";
import "../../../core/theme/campus_theme.dart";
import "../../../core/widgets/async_panel.dart";
import "../../auth/presentation/auth_controller.dart";
import "../domain/news_article.dart";

class NewsScreen extends ConsumerWidget {
  const NewsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final isDemo = ref.watch(authControllerProvider).isDemo;
    return Scaffold(
      appBar: AppBar(title: const Text("Berita")),
      body: isDemo ? const _DemoNewsList() : const _NewsUnavailable(),
    );
  }
}

class NewsDetailScreen extends ConsumerWidget {
  const NewsDetailScreen({super.key, required this.articleId});

  final String articleId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final isDemo = ref.watch(authControllerProvider).isDemo;
    final article = NewsArticle.demo.where((item) => item.id == articleId).firstOrNull;
    return Scaffold(
      appBar: AppBar(title: const Text("Detail berita")),
      body: !isDemo
          ? const _NewsUnavailable()
          : article == null
          ? _MissingArticle(onBack: () => context.go("/app/berita"))
          : _ArticleDetail(article: article),
    );
  }
}

class _DemoNewsList extends StatelessWidget {
  const _DemoNewsList();

  @override
  Widget build(BuildContext context) => ListView(
    padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
    children: [
      Text("Berita kampus dan kabar pendidikan.", style: Theme.of(context).textTheme.bodyLarge),
      const SizedBox(height: 20),
      Text("Berita kampus", style: Theme.of(context).textTheme.titleLarge),
      const SizedBox(height: 8),
      const EmptyPanel(
        title: "Belum ada berita kampus",
        body: "Berita kampus akan tampil setelah sumber resmi tersedia.",
        icon: Icons.newspaper_outlined,
      ),
      const SizedBox(height: 16),
      Text("Kabar pendidikan · contoh demo", style: Theme.of(context).textTheme.titleLarge),
      const SizedBox(height: 12),
      ...NewsArticle.demo.map(
        (article) => Padding(
          padding: const EdgeInsets.only(bottom: 12),
          child: _NewsCard(article: article),
        ),
      ),
    ],
  );
}

class _NewsCard extends StatelessWidget {
  const _NewsCard({required this.article});

  final NewsArticle article;

  @override
  Widget build(BuildContext context) {
    final date = _formatDate(article.publishedAt);
    return Card(
      child: Semantics(
        label: "${article.title}. Kabar pendidikan. Contoh demo. $date",
        button: true,
        child: ListTile(
          minTileHeight: 76,
          contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
          leading: const Icon(Icons.newspaper_outlined),
          title: Text(article.title, maxLines: 2, overflow: TextOverflow.ellipsis),
          subtitle: Padding(
            padding: const EdgeInsets.only(top: 4),
            child: Text(date, maxLines: 1, overflow: TextOverflow.ellipsis),
          ),
          trailing: const Icon(Icons.chevron_right),
          onTap: () => context.push("/app/berita/${Uri.encodeComponent(article.id)}"),
        ),
      ),
    );
  }
}

class _ArticleDetail extends StatelessWidget {
  const _ArticleDetail({required this.article});

  final NewsArticle article;

  @override
  Widget build(BuildContext context) => ListView(
    padding: const EdgeInsets.fromLTRB(20, 20, 20, 28),
    children: [
      Semantics(
        label: "Artikel contoh. Kabar pendidikan.",
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
          decoration: BoxDecoration(
            color: Theme.of(context).colorScheme.secondaryContainer,
            borderRadius: BorderRadius.circular(12),
          ),
          child: const Text("ARTIKEL CONTOH · KABAR PENDIDIKAN"),
        ),
      ),
      const SizedBox(height: 16),
      Semantics(
        header: true,
        child: Text(article.title, style: Theme.of(context).textTheme.headlineMedium),
      ),
      const SizedBox(height: 8),
      Text(
        _formatDate(article.publishedAt),
        style: TextStyle(color: Theme.of(context).extension<CampusColors>()!.muted),
      ),
      const SizedBox(height: 20),
      Text(article.summary, style: Theme.of(context).textTheme.titleMedium),
      const SizedBox(height: 16),
      for (final paragraph in article.paragraphs) ...[
        Text(paragraph, style: Theme.of(context).textTheme.bodyLarge),
        const SizedBox(height: 16),
      ],
      OutlinedButton.icon(
        onPressed: () => context.go("/app/berita"),
        icon: const Icon(Icons.arrow_back),
        label: const Text("Kembali ke berita"),
      ),
    ],
  );
}

class _MissingArticle extends StatelessWidget {
  const _MissingArticle({required this.onBack});

  final VoidCallback onBack;

  @override
  Widget build(BuildContext context) => Center(
    child: Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const EmptyPanel(
            title: "Berita tidak ditemukan",
            body: "Artikel contoh ini tidak tersedia.",
            icon: Icons.newspaper_outlined,
          ),
          const SizedBox(height: 12),
          OutlinedButton.icon(
            onPressed: onBack,
            icon: const Icon(Icons.arrow_back),
            label: const Text("Kembali ke berita"),
          ),
        ],
      ),
    ),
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
            "Artikel contoh hanya ditampilkan dalam mode demo. Berita kampus akan tersedia setelah API dan kebijakan sumber disetujui.",
            textAlign: TextAlign.center,
            style: TextStyle(color: Theme.of(context).extension<CampusColors>()!.muted),
          ),
        ],
      ),
    ),
  );
}

String _formatDate(DateTime publishedAt) {
  final local = CampusDateTime.inJakarta(publishedAt);
  return DateFormat("d MMMM y", "id_ID").format(local);
}
