import "package:campusos/core/push/push_service.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:flutter_test/flutter_test.dart";

void main() {
  test("push stays unconfigured until Firebase is provided", () async {
    final container = ProviderContainer();
    addTearDown(container.dispose);

    final service = container.read(pushServiceProvider);
    expect(service.isConfigured, isFalse);
    expect(await service.obtainToken(), isNull);
  });

  test("the registrar never uploads without a token", () async {
    final uploaded = <String>[];
    final registrar = PushTokenRegistrar(
      const UnconfiguredPushService(),
      (token) async => uploaded.add(token),
    );

    expect(await registrar.register(), isNull);
    expect(uploaded, isEmpty);
    await registrar.unregister();
  });
}
