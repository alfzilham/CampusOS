import "package:campusos/core/config/campus_datetime.dart";
import "package:flutter_test/flutter_test.dart";

void main() {
  test("Jakarta wall time converts to UTC and back without using device timezone", () {
    final utc = CampusDateTime.fromJakarta(year: 2026, month: 12, day: 3, hour: 10, minute: 30);

    expect(utc, DateTime.utc(2026, 12, 3, 3, 30));
    expect(CampusDateTime.inJakarta(utc), DateTime.utc(2026, 12, 3, 10, 30));
  });

  test("Jakarta day boundary maps to 17:00 UTC on the previous date", () {
    expect(
      CampusDateTime.fromJakarta(year: 2026, month: 12, day: 3),
      DateTime.utc(2026, 12, 2, 17),
    );
  });
}
