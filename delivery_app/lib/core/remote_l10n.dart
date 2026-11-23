import 'dart:async';

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter/foundation.dart';

import 'auth_service.dart';
import 'config.dart';

/// A language offered in the app (built in, or added in Admin → Languages).
class LanguageOption {
  final String code;
  final String name;
  final bool rtl;
  const LanguageOption(this.code, this.name, {this.rtl = false});
}

/// Languages and texts managed in the admin panel (Admin → Languages):
///  - `languages/{code}`                   { name, is_rtl, is_default, status } → the language picker and text direction
///  - `translations/{code}_delivery_app`   { data: { key: text } }              → texts for that language ("Rider App")
/// Both collections are publicly readable. An admin text wins over the built-in text, and every missing text falls
/// back to English. In the offline demo (USE_MOCK) nothing is loaded.
class RemoteL10n {
  RemoteL10n._();

  static const platform = 'delivery_app';

  /// Bumped whenever languages or texts arrive, so the app reloads its localizations.
  static final ValueNotifier<int> version = ValueNotifier(0);

  /// Active admin languages (default first); empty until loaded or when none are configured.
  static List<LanguageOption> languages = const [];

  static final Map<String, Map<String, String>> _texts = {};
  static final Set<String> _requested = {};
  static Future<void>? _languagesFuture;

  static bool get _enabled => !AppConfig.useMock && FirebaseInit.ready;

  /// Admin text for [key] in [code], if any.
  static String? text(String code, String key) => _texts[code]?[key];

  /// Loads the language list and the English texts (fallback for every language). Safe to call more than once.
  static Future<void> init() {
    if (!_enabled) return Future.value();
    return _languagesFuture ??= _loadLanguages().whenComplete(() => loadTexts('en'));
  }

  static Future<void> _loadLanguages() async {
    try {
      final snap = await FirebaseFirestore.instance.collection('languages').get().timeout(const Duration(seconds: 12));
      final docs = snap.docs.where((d) {
        final s = d.data()['status'];
        return s == 'active' || s == true;
      }).toList()
        ..sort((a, b) {
          final da = a.data()['is_default'] == true ? 0 : 1, db = b.data()['is_default'] == true ? 0 : 1;
          return da != db ? da - db : a.id.compareTo(b.id);
        });
      languages = [
        for (final d in docs) LanguageOption(d.id, '${d.data()['name'] ?? d.id}', rtl: d.data()['is_rtl'] == true),
      ];
      version.value++;
    } catch (e) {
      _languagesFuture = null; // retry on the next init()
      debugPrint('[l10n] admin languages unavailable: $e');
    }
  }

  /// Loads `translations/{code}_delivery_app` once.
  static Future<void> loadTexts(String code) async {
    if (!_enabled || code.isEmpty || _requested.contains(code)) return;
    _requested.add(code);
    try {
      final snap = await FirebaseFirestore.instance
          .collection('translations')
          .doc('${code}_$platform')
          .get()
          .timeout(const Duration(seconds: 12));
      final data = snap.data()?['data'];
      if (data is! Map) return;
      final map = <String, String>{
        for (final e in data.entries)
          if (e.value is String && (e.value as String).trim().isNotEmpty) '${e.key}': e.value as String,
      };
      if (map.isEmpty) return;
      _texts[code] = map;
      version.value++;
    } catch (e) {
      _requested.remove(code); // retry later (e.g. offline)
      debugPrint('[l10n] admin texts for $code unavailable: $e');
    }
  }
}
