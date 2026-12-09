import "package:dio/dio.dart";
import "package:flutter_test/flutter_test.dart";
import "package:mocktail/mocktail.dart";

import "package:campusos/features/update/data/update_service.dart";

class _MockDio extends Mock implements Dio {}

Map<String, Object?> release({
  int build = 3,
  int min = 1,
  Object? url = "https://therealcampusos.vercel.app/a.apk",
}) => {
  "version": "1.0.2",
  "build": build,
  "minSupportedBuild": min,
  "releasedAt": "2026-12-09T00:00:00.000Z",
  "sizeBytes": 100,
  "sha256": "a" * 64,
  "url": url,
  "notes": ["Catatan"],
};

void main() {
  const host = "therealcampusos.vercel.app";

  test("unreleased metadata is unavailable, not up to date", () {
    final r = AndroidRelease.tryParse(release(url: null), trustedHost: host);
    expect(decideUpdate(r, 1).status, UpdateStatus.unavailable);
    expect(decideUpdate(null, 1).status, UpdateStatus.unavailable);
  });

  test("compares build numbers", () {
    final r = AndroidRelease.tryParse(release(build: 3, min: 2), trustedHost: host);
    expect(decideUpdate(r, 3).status, UpdateStatus.upToDate);
    expect(decideUpdate(r, 2).status, UpdateStatus.available);
    expect(decideUpdate(r, 1).status, UpdateStatus.required);
  });

  test("rejects insecure or foreign download URLs", () {
    expect(
      AndroidRelease.tryParse(
        release(url: "http://therealcampusos.vercel.app/a.apk"),
        trustedHost: host,
      ),
      isNull,
    );
    expect(
      AndroidRelease.tryParse(release(url: "https://evil.example/a.apk"), trustedHost: host),
      isNull,
    );
    expect(
      AndroidRelease.tryParse(
        release(url: "https://github.com/alfzilham/CampusOS/releases/download/app-v1/a.apk"),
        trustedHost: host,
      ),
      isNotNull,
    );
  });

  test("rejects malformed payloads", () {
    expect(AndroidRelease.tryParse("nope"), isNull);
    expect(AndroidRelease.tryParse({"version": 1}), isNull);
  });

  test("network failure is unavailable", () async {
    final dio = _MockDio();
    when(() => dio.get<Object?>(any())).thenThrow(DioException(requestOptions: RequestOptions()));
    final service = UpdateService(dio: dio, currentBuild: () async => 1, baseUrl: "https://$host");
    expect((await service.check()).status, UpdateStatus.unavailable);
  });

  test("fetches the metadata and decides", () async {
    final dio = _MockDio();
    when(() => dio.get<Object?>("https://$host/downloads/android.json")).thenAnswer(
      (_) async => Response<Object?>(data: release(build: 5), requestOptions: RequestOptions()),
    );
    final service = UpdateService(dio: dio, currentBuild: () async => 1, baseUrl: "https://$host");
    expect((await service.check()).status, UpdateStatus.available);
  });
}
