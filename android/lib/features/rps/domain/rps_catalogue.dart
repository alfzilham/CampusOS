import "rps_document.dart";

class RpsCatalogue {
  const RpsCatalogue._();

  static List<RpsDocument> search({required String termId, required String query}) {
    final normalized = query.trim().toLowerCase();
    return rpsDemoDocuments
        .where((document) => document.termId == termId)
        .where(
          (document) =>
              normalized.isEmpty ||
              document.code.toLowerCase().contains(normalized) ||
              document.title.toLowerCase().contains(normalized),
        )
        .toList(growable: false);
  }
}
