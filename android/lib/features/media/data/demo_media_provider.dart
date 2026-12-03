import "package:flutter_riverpod/flutter_riverpod.dart";

import "../domain/media_file.dart";

final demoMediaFilesProvider = Provider<List<MediaFile>>((ref) => demoMediaFiles);
