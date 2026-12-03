class CampusDateTime {
  const CampusDateTime._();

  static const offset = Duration(hours: 7);

  /// Returns a UTC value whose calendar fields represent Asia/Jakarta wall time.
  static DateTime now() => DateTime.now().toUtc().add(offset);

  /// Converts an absolute timestamp to fields suitable for id-ID display in UTC+7.
  static DateTime inJakarta(DateTime value) => value.toUtc().add(offset);

  /// Converts Jakarta wall-clock fields to the matching UTC instant.
  static DateTime fromJakarta({
    required int year,
    required int month,
    required int day,
    int hour = 0,
    int minute = 0,
  }) => DateTime.utc(year, month, day, hour, minute).subtract(offset);

  /// UTC instant for midnight at the start of the current Jakarta calendar day.
  static DateTime startOfTodayUtc() {
    final jakarta = now();
    return fromJakarta(year: jakarta.year, month: jakarta.month, day: jakarta.day);
  }
}
