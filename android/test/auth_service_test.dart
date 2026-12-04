import "package:flutter_test/flutter_test.dart";

import "package:campusos/features/auth/data/auth_service.dart";

void main() {
  test("requests scopes used by server-mode API features", () {
    expect(
      AuthService.oauthScopes,
      containsAll([
        "profile:read",
        "tasks:read",
        "schedule:read",
        "academic:read",
        "notifications:read",
        "notifications:write",
      ]),
    );
  });
}
