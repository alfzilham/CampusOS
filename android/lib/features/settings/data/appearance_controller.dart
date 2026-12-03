import "dart:async";

import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:material_ui/material_ui.dart";
import "package:shared_preferences/shared_preferences.dart";

final appearanceControllerProvider = NotifierProvider<AppearanceController, ThemeMode>(
  AppearanceController.new,
);

class AppearanceController extends Notifier<ThemeMode> {
  bool _userSelected = false;

  @override
  ThemeMode build() {
    scheduleMicrotask(_restore);
    return ThemeMode.system;
  }

  Future<void> setMode(ThemeMode mode) async {
    _userSelected = true;
    state = mode;
    final preferences = await SharedPreferences.getInstance();
    await preferences.setString("appearance_mode", mode.name);
  }

  Future<void> _restore() async {
    final preferences = await SharedPreferences.getInstance();
    if (_userSelected) return;
    final saved = preferences.getString("appearance_mode");
    if (saved == null) return;
    state = ThemeMode.values.firstWhere(
      (mode) => mode.name == saved,
      orElse: () => ThemeMode.system,
    );
  }
}
