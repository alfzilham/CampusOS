import "dart:io";

import "package:campusos/features/academic/domain/academic_module.dart";
import "package:flutter_test/flutter_test.dart";
import "package:yaml/yaml.dart";

void main() {
  final document = loadYaml(File("../docs/openapi.yaml").readAsStringSync()) as YamlMap;
  final components = document["components"] as YamlMap;
  final schemas = components["schemas"] as YamlMap;

  test("academic module parser follows the OpenAPI fields and enums", () {
    final schema = schemas["AcademicModule"] as YamlMap;
    final properties = schema["properties"] as YamlMap;
    expect((schema["required"] as YamlList).cast<String>().toSet(), {
      "slug",
      "title",
      "description",
      "icon",
    });
    expect(properties.keys.cast<String>().toSet(), {"slug", "title", "description", "icon"});
    expect(
      ((properties["slug"] as YamlMap)["enum"] as YamlList).cast<String>().toSet(),
      academicModuleSlugs,
    );
    expect(
      ((properties["icon"] as YamlMap)["enum"] as YamlList).cast<String>().toSet(),
      academicModuleIcons,
    );

    final module = AcademicModule.fromJson({
      "slug": "presensi-qr",
      "title": "Presensi QR Code",
      "description": "Pindai kode QR presensi di kelas.",
      "icon": "QrCode",
    });
    expect(module.slug, "presensi-qr");
    expect(() => AcademicModule.fromJson({"slug": "unknown"}), throwsFormatException);
  });

  test("academic module page reads the documented response envelope", () {
    final page = AcademicModulePage.fromEnvelope({
      "data": [
        {
          "slug": "krs",
          "title": "KRS",
          "description": "Kartu Rencana Studi semester berjalan.",
          "icon": "ClipboardList",
        },
      ],
      "meta": {
        "pagination": {"page": 1, "limit": 100, "total": 1, "totalPages": 1},
      },
    });
    expect(page.items.single.title, "KRS");
    expect(page.total, 1);
    expect(page.totalPages, 1);
  });
}
