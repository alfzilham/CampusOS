import "package:flutter_test/flutter_test.dart";

import "package:campusos/core/config/app_config.dart";

List<String> check({
  String url = "https://therealcampusos.vercel.app",
  String id = "campusos-mobile",
  bool demo = false,
  bool release = true,
}) => AppConfig.validate(release: release, baseUrl: url, clientId: id, demo: demo);

void main() {
  test("accepts the production configuration", () {
    expect(check(), isEmpty);
  });

  test("debug builds are never blocked", () {
    expect(check(url: "", id: "", demo: true, release: false), isEmpty);
  });

  test("release requires an API URL and client id", () {
    expect(check(url: "", id: ""), hasLength(2));
  });

  test("release rejects cleartext, local and private URLs", () {
    for (final url in [
      "http://therealcampusos.vercel.app",
      "https://localhost:3000",
      "https://10.0.2.2",
      "https://192.168.1.5",
      "https://127.0.0.1",
      "https://myhost.local",
      "https://user:pw@example.com",
      "not a url",
    ]) {
      expect(check(url: url), isNotEmpty, reason: url);
    }
  });

  test("release rejects demo mode", () {
    expect(check(demo: true), hasLength(1));
  });

  test("messages never echo configuration values", () {
    final text = check(url: "http://secret-host.example", id: "").join(" ");
    expect(text.contains("secret-host"), isFalse);
  });
}
