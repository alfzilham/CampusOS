import "package:material_ui/material_ui.dart";

class CampusTheme {
  const CampusTheme._();

  static const primary = Color(0xFF13794C);
  static const forest = Color(0xFF103C2D);
  static const yellow = Color(0xFFF9B411);
  static const danger = Color(0xFFA62B32);

  static ThemeData light() => _theme(
    brightness: Brightness.light,
    background: const Color(0xFFF7F8F4),
    surface: Colors.white,
    ink: const Color(0xFF17251E),
    muted: const Color(0xFF526259),
    line: const Color(0xFFDFE6DD),
    subtle: const Color(0xFFEEF2E9),
  );

  static ThemeData dark() => _theme(
    brightness: Brightness.dark,
    background: const Color(0xFF101A15),
    surface: const Color(0xFF17251E),
    ink: const Color(0xFFF1F5F0),
    muted: const Color(0xFFC1CEC4),
    line: const Color(0xFF35463B),
    subtle: const Color(0xFF203329),
  );

  static ThemeData _theme({
    required Brightness brightness,
    required Color background,
    required Color surface,
    required Color ink,
    required Color muted,
    required Color line,
    required Color subtle,
  }) {
    final scheme = ColorScheme.fromSeed(
      seedColor: primary,
      brightness: brightness,
      surface: surface,
      primary: primary,
      onPrimary: Colors.white,
      secondary: yellow,
      onSecondary: const Color(0xFF3A2A00),
      error: danger,
      onError: Colors.white,
    );
    return ThemeData(
      useMaterial3: true,
      colorScheme: scheme,
      scaffoldBackgroundColor: background,
      appBarTheme: AppBarTheme(
        backgroundColor: background,
        foregroundColor: ink,
        surfaceTintColor: Colors.transparent,
        titleTextStyle: TextStyle(color: ink, fontSize: 20, fontWeight: FontWeight.w700),
      ),
      cardTheme: CardThemeData(
        color: surface,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      ),
      dividerTheme: DividerThemeData(color: line, thickness: 1, space: 1),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: surface,
        indicatorColor: const Color(0xFFE3F1E6),
        labelTextStyle: WidgetStateProperty.resolveWith(
          (states) => TextStyle(
            color: states.contains(WidgetState.selected) ? primary : muted,
            fontSize: 11,
            fontWeight: states.contains(WidgetState.selected) ? FontWeight.w700 : FontWeight.w500,
          ),
        ),
        height: 72,
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: surface,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide(color: line),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: BorderSide(color: line),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(12),
          borderSide: const BorderSide(color: primary, width: 2),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          minimumSize: const Size(48, 48),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        ),
      ),
      textTheme: Typography.material2021().black.apply(bodyColor: ink, displayColor: ink),
      extensions: [CampusColors(muted: muted, line: line, subtle: subtle, forest: forest)],
    );
  }
}

@immutable
class CampusColors extends ThemeExtension<CampusColors> {
  const CampusColors({
    required this.muted,
    required this.line,
    required this.subtle,
    required this.forest,
  });

  final Color muted;
  final Color line;
  final Color subtle;
  final Color forest;

  @override
  CampusColors copyWith({Color? muted, Color? line, Color? subtle, Color? forest}) => CampusColors(
    muted: muted ?? this.muted,
    line: line ?? this.line,
    subtle: subtle ?? this.subtle,
    forest: forest ?? this.forest,
  );

  @override
  CampusColors lerp(ThemeExtension<CampusColors>? other, double t) {
    if (other is! CampusColors) return this;
    return CampusColors(
      muted: Color.lerp(muted, other.muted, t)!,
      line: Color.lerp(line, other.line, t)!,
      subtle: Color.lerp(subtle, other.subtle, t)!,
      forest: Color.lerp(forest, other.forest, t)!,
    );
  }
}
