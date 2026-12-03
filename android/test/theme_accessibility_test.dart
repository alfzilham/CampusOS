import "package:campusos/core/theme/campus_theme.dart";
import "package:flutter_test/flutter_test.dart";
import "package:material_ui/material_ui.dart";

void main() {
  for (final (name, theme) in [
    ("light", CampusTheme.light()),
    ("dark", CampusTheme.dark()),
  ]) {
    test("$name theme keeps text and state colors above WCAG AA contrast", () {
      final scheme = theme.colorScheme;
      final colors = theme.extension<CampusColors>()!;
      final surface = theme.cardTheme.color!;
      final background = theme.scaffoldBackgroundColor;
      final indicator = theme.navigationBarTheme.indicatorColor as Color;

      _expectTextContrast(theme.textTheme.bodyMedium!.color!, background, "$name body/page");
      _expectTextContrast(theme.textTheme.bodyMedium!.color!, surface, "$name body/card");
      _expectTextContrast(colors.muted, background, "$name muted/page");
      _expectTextContrast(colors.muted, surface, "$name muted/card");
      _expectTextContrast(scheme.onSurfaceVariant, background, "$name variant/page");
      _expectTextContrast(scheme.onSurfaceVariant, surface, "$name variant/card");
      _expectTextContrast(scheme.primary, background, "$name primary/page");
      _expectTextContrast(scheme.primary, surface, "$name primary/card");
      _expectTextContrast(scheme.primary, indicator, "$name selected navigation label");
      _expectTextContrast(scheme.onPrimary, scheme.primary, "$name filled control label");
      _expectTextContrast(scheme.error, surface, "$name error text");
      _expectTextContrast(scheme.onError, scheme.error, "$name error control label");
      _expectTextContrast(colors.statusDone, colors.statusDoneFill, "$name completed status");
      _expectTextContrast(
        colors.statusAssigned,
        colors.statusAssignedFill,
        "$name assigned status",
      );
      _expectTextContrast(colors.statusMissing, colors.statusMissingFill, "$name missing status");
      _expectTextContrast(CampusTheme.primary, const Color(0xFFE3F1E6), "$name avatar label");
      _expectTextContrast(scheme.onSecondary, const Color(0xFFFFF3CE), "$name demo banner");
      _expectTextContrast(Colors.white, CampusTheme.forest, "$name summary title");
      _expectTextContrast(
        Color.alphaBlend(const Color(0xB3FFFFFF), CampusTheme.forest),
        CampusTheme.forest,
        "$name summary secondary text",
      );
      _expectTextContrast(theme.textTheme.bodyMedium!.color!, colors.subtle, "$name subtle panel");
    });
  }
}

void _expectTextContrast(Color foreground, Color background, String pair) {
  final lightness = foreground.computeLuminance();
  final backgroundLightness = background.computeLuminance();
  final ratio = (lightness > backgroundLightness ? lightness : backgroundLightness) + 0.05;
  final divisor = (lightness < backgroundLightness ? lightness : backgroundLightness) + 0.05;
  expect(ratio / divisor, greaterThanOrEqualTo(4.5), reason: pair);
}
