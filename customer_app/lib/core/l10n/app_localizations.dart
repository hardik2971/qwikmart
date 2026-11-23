import 'dart:async';
import 'dart:convert';

import 'package:flutter/cupertino.dart' show CupertinoLocalizations;
import 'package:flutter/foundation.dart' show SynchronousFuture;
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_localizations/flutter_localizations.dart';

import 'remote_l10n.dart';

export 'remote_l10n.dart' show LanguageOption, RemoteL10n;

/// Localizations: admin texts (Admin → Languages → Customer App, see [RemoteL10n]) over the bundled
/// `assets/l10n/<lang>.json` (en, ar, hi). Missing keys fall back to English, then to the key itself.
/// Languages added in the admin panel appear in the language picker automatically.
class AppLocalizations {
  final Locale locale;
  final Map<String, String> _strings;
  final Map<String, String> _fallback;

  AppLocalizations(this.locale, this._strings, this._fallback);

  /// Languages bundled with the app (always available, also offline / in demo mode).
  static const builtInLanguages = [
    LanguageOption('en', 'English'),
    LanguageOption('ar', 'العربية', rtl: true),
    LanguageOption('hi', 'हिन्दी'),
  ];
  static const _rtlScripts = {'ar', 'ur', 'fa', 'he', 'ps', 'sd', 'ug', 'yi', 'ckb'};

  /// Languages to offer: the admin's active languages, else the built-in three.
  static List<LanguageOption> get options => RemoteL10n.languages.isNotEmpty ? RemoteL10n.languages : builtInLanguages;

  /// code → display name of [options].
  static Map<String, String> get languages => {for (final o in options) o.code: o.name};

  static List<Locale> get supportedLocales => [
        for (final code in {for (final o in builtInLanguages) o.code, for (final o in RemoteL10n.languages) o.code}) Locale(code),
      ];

  static bool rtlOf(String code) {
    for (final o in [...RemoteL10n.languages, ...builtInLanguages]) {
      if (o.code == code) return o.rtl;
    }
    return _rtlScripts.contains(code);
  }

  /// Delegates for MaterialApp: app texts + Flutter's own texts, with English Material/Cupertino texts (and the right
  /// text direction) for languages Flutter does not ship, so any admin-added language works.
  static List<LocalizationsDelegate<dynamic>> delegates(int version) => [
        _AppLocalizationsDelegate(version),
        GlobalMaterialLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
        const _FallbackMaterialDelegate(),
        const _FallbackCupertinoDelegate(),
        const _FallbackWidgetsDelegate(),
      ];

  static AppLocalizations of(BuildContext context) =>
      Localizations.of<AppLocalizations>(context, AppLocalizations) ?? AppLocalizations(const Locale('en'), const {}, const {});

  bool get isRtl => rtlOf(locale.languageCode);

  String t(String key, [Map<String, Object?>? args]) {
    final code = locale.languageCode;
    var s = RemoteL10n.text(code, key) ?? _strings[key] ?? RemoteL10n.text('en', key) ?? _fallback[key] ?? key;
    if (args != null) {
      args.forEach((k, v) => s = s.replaceAll('{$k}', '${v ?? ''}'));
    }
    return s;
  }

  static final Map<String, Map<String, String>> _cache = {};

  static Future<Map<String, String>> _loadJson(String code) async {
    if (_cache.containsKey(code)) return _cache[code]!;
    try {
      final raw = await rootBundle.loadString('assets/l10n/$code.json');
      final map = (json.decode(raw) as Map).map((k, v) => MapEntry(k.toString(), v.toString()));
      return _cache[code] = map;
    } catch (_) {
      // not bundled (a language added in the admin panel): its texts come from RemoteL10n only
      return _cache[code] = {};
    }
  }

  static Future<AppLocalizations> load(Locale locale) async {
    final code = locale.languageCode;
    unawaited(RemoteL10n.loadTexts(code)); // arrives later → RemoteL10n.version → reload
    final fallback = await _loadJson('en');
    final strings = code == 'en' ? fallback : await _loadJson(code);
    return AppLocalizations(locale, strings, fallback);
  }
}

class _AppLocalizationsDelegate extends LocalizationsDelegate<AppLocalizations> {
  final int version;
  const _AppLocalizationsDelegate(this.version);

  @override
  bool isSupported(Locale locale) => true;

  @override
  Future<AppLocalizations> load(Locale locale) => AppLocalizations.load(locale);

  @override
  bool shouldReload(_AppLocalizationsDelegate old) => old.version != version;
}

/// English Material texts for languages Flutter has no Material translations for.
class _FallbackMaterialDelegate extends LocalizationsDelegate<MaterialLocalizations> {
  const _FallbackMaterialDelegate();
  @override
  bool isSupported(Locale locale) => !GlobalMaterialLocalizations.delegate.isSupported(locale);
  @override
  Future<MaterialLocalizations> load(Locale locale) => GlobalMaterialLocalizations.delegate.load(const Locale('en'));
  @override
  bool shouldReload(_FallbackMaterialDelegate old) => false;
}

class _FallbackCupertinoDelegate extends LocalizationsDelegate<CupertinoLocalizations> {
  const _FallbackCupertinoDelegate();
  @override
  bool isSupported(Locale locale) => !GlobalCupertinoLocalizations.delegate.isSupported(locale);
  @override
  Future<CupertinoLocalizations> load(Locale locale) => GlobalCupertinoLocalizations.delegate.load(const Locale('en'));
  @override
  bool shouldReload(_FallbackCupertinoDelegate old) => false;
}

/// Text direction for languages Flutter does not ship (from the admin "RTL" flag).
class _FallbackWidgetsDelegate extends LocalizationsDelegate<WidgetsLocalizations> {
  const _FallbackWidgetsDelegate();
  @override
  bool isSupported(Locale locale) => !GlobalWidgetsLocalizations.delegate.isSupported(locale);
  @override
  Future<WidgetsLocalizations> load(Locale locale) =>
      SynchronousFuture(AppLocalizations.rtlOf(locale.languageCode) ? const _RtlWidgetsLocalizations() : const DefaultWidgetsLocalizations());
  @override
  bool shouldReload(_FallbackWidgetsDelegate old) => false;
}

class _RtlWidgetsLocalizations extends DefaultWidgetsLocalizations {
  const _RtlWidgetsLocalizations();
  @override
  TextDirection get textDirection => TextDirection.rtl;
}

extension TrX on BuildContext {
  String tr(String key, [Map<String, Object?>? args]) => AppLocalizations.of(this).t(key, args);
}
