import "package:flutter_riverpod/flutter_riverpod.dart";

import "../../../core/providers.dart";
import "../domain/news_models.dart";

class NewsQuery {
  const NewsQuery({this.category, this.q = ""});

  final String? category;
  final String q;

  @override
  bool operator ==(Object other) =>
      other is NewsQuery && other.category == category && other.q == q;

  @override
  int get hashCode => Object.hash(category, q);
}

final newsListProvider = FutureProvider.family<List<NewsSummary>, NewsQuery>(
  (ref, query) => ref
      .watch(apiClientProvider)
      .getNews(category: query.category, q: query.q.isEmpty ? null : query.q),
);

final newsArticleProvider = FutureProvider.family<NewsArticle, String>(
  (ref, slug) => ref.watch(apiClientProvider).getNewsArticle(slug),
);
