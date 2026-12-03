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
    final isDark = brightness == Brightness.dark;
    final themePrimary = isDark ? const Color(0xFF4EBD85) : primary;
    final onThemePrimary = isDark ? const Color(0xFF063B25) : Colors.white;
    final themeError = isDark ? const Color(0xFFFF9B9E) : danger;
    final onThemeError = isDark ? const Color(0xFF410006) : Colors.white;
    final scheme = ColorScheme.fromSeed(
      seedColor: primary,
      brightness: brightness,
      surface: surface,
      primary: themePrimary,
      onPrimary: onThemePrimary,
      secondary: yellow,
      onSecondary: const Color(0xFF3A2A00),
      error: themeError,
      onError: onThemeError,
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
        indicatorColor: isDark ? const Color(0xFF203329) : const Color(0xFFE3F1E6),
        labelTextStyle: WidgetStateProperty.resolveWith(
          (states) => TextStyle(
            color: states.contains(WidgetState.selected) ? themePrimary : muted,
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
          borderSide: BorderSide(color: themePrimary, width: 2),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          minimumSize: const Size(48, 48),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        ),
      ),
      textTheme: Typography.material2021().black.apply(bodyColor: ink, displayColor: ink),
      extensions: [
        CampusColors(
          muted: muted,
          line: line,
          subtle: subtle,
          forest: forest,
          statusDone: isDark ? const Color(0xFF79D5A5) : const Color(0xFF105E3A),
          statusDoneFill: isDark ? const Color(0xFF1D372B) : const Color(0xFFE4F1E8),
          statusAssigned: isDark ? const Color(0xFFFFD56A) : const Color(0xFF705000),
          statusAssignedFill: isDark ? const Color(0xFF3A321D) : const Color(0xFFFFF1C9),
          statusMissing: isDark ? const Color(0xFFFF969A) : const Color(0xFF8B2028),
          statusMissingFill: isDark ? const Color(0xFF3A2427) : const Color(0xFFF8E5E6),
        ),
      ],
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
    required this.statusDone,
    required this.statusDoneFill,
    required this.statusAssigned,
    required this.statusAssignedFill,
    required this.statusMissing,
    required this.statusMissingFill,
  });

  final Color muted;
  final Color line;
  final Color subtle;
  final Color forest;
  final Color statusDone;
  final Color statusDoneFill;
  final Color statusAssigned;
  final Color statusAssignedFill;
  final Color statusMissing;
  final Color statusMissingFill;

  @override
  CampusColors copyWith({
    Color? muted,
    Color? line,
    Color? subtle,
    Color? forest,
    Color? statusDone,
    Color? statusDoneFill,
    Color? statusAssigned,
    Color? statusAssignedFill,
    Color? statusMissing,
    Color? statusMissingFill,
  }) => CampusColors(
    muted: muted ?? this.muted,
    line: line ?? this.line,
    subtle: subtle ?? this.subtle,
    forest: forest ?? this.forest,
    statusDone: statusDone ?? this.statusDone,
    statusDoneFill: statusDoneFill ?? this.statusDoneFill,
    statusAssigned: statusAssigned ?? this.statusAssigned,
    statusAssignedFill: statusAssignedFill ?? this.statusAssignedFill,
    statusMissing: statusMissing ?? this.statusMissing,
    statusMissingFill: statusMissingFill ?? this.statusMissingFill,
  );

  @override
  CampusColors lerp(ThemeExtension<CampusColors>? other, double t) {
    if (other is! CampusColors) return this;
    return CampusColors(
      muted: Color.lerp(muted, other.muted, t)!,
      line: Color.lerp(line, other.line, t)!,
      subtle: Color.lerp(subtle, other.subtle, t)!,
      forest: Color.lerp(forest, other.forest, t)!,
      statusDone: Color.lerp(statusDone, other.statusDone, t)!,
      statusDoneFill: Color.lerp(statusDoneFill, other.statusDoneFill, t)!,
      statusAssigned: Color.lerp(statusAssigned, other.statusAssigned, t)!,
      statusAssignedFill: Color.lerp(statusAssignedFill, other.statusAssignedFill, t)!,
      statusMissing: Color.lerp(statusMissing, other.statusMissing, t)!,
      statusMissingFill: Color.lerp(statusMissingFill, other.statusMissingFill, t)!,
    );
  }
}
