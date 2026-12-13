import "package:file_picker/file_picker.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";

class PickedFile {
  const PickedFile({required this.name, required this.bytes, required this.contentType});

  final String name;
  final List<int> bytes;
  final String? contentType;
}

abstract interface class FilePickerGateway {
  Future<PickedFile?> pick();
}

final filePickerProvider = Provider<FilePickerGateway>(
  (ref) => const SystemFilePickerGateway(),
);

class SystemFilePickerGateway implements FilePickerGateway {
  const SystemFilePickerGateway();

  static const allowedExtensions = ["pdf", "png", "jpg", "jpeg", "webp", "txt"];

  @override
  Future<PickedFile?> pick() async {
    final files = await FilePicker.pickFiles(
      type: FileType.custom,
      allowedExtensions: allowedExtensions,
    );
    if (files.isEmpty) return null;
    final file = files.single;
    final bytes = await file.xFile.readAsBytes();
    return PickedFile(
      name: file.name,
      bytes: bytes,
      contentType: contentTypeFor(file.extension),
    );
  }
}

String? contentTypeFor(String? extension) => switch (extension?.toLowerCase()) {
  "pdf" => "application/pdf",
  "png" => "image/png",
  "jpg" || "jpeg" => "image/jpeg",
  "webp" => "image/webp",
  "txt" => "text/plain",
  _ => null,
};
