import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'core/config.dart';
import 'core/l10n/app_localizations.dart';
import 'core/router.dart';
import 'core/theme.dart';
import 'providers/providers.dart';

class QwikMartApp extends ConsumerWidget {
  const QwikMartApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final router = ref.watch(routerProvider);
    final locale = ref.watch(sessionProvider.select((s) => s.locale));
    final themeMode = ref.watch(sessionProvider.select((s) => s.themeMode));

    // Rebuilds when the admin languages / texts arrive (RemoteL10n), so new texts show without a restart.
    return ValueListenableBuilder<int>(
      valueListenable: RemoteL10n.version,
      builder: (context, version, _) {
        // a language switched off in the admin panel → the admin's default language
        final admin = RemoteL10n.languages;
        final code = admin.isEmpty || admin.any((l) => l.code == locale) ? locale : admin.first.code;
        return MaterialApp.router(
          title: AppConfig.appName,
          debugShowCheckedModeBanner: false,
          theme: AppTheme.light(),
          darkTheme: AppTheme.dark(),
          themeMode: themeMode,
          locale: Locale(code),
          supportedLocales: AppLocalizations.supportedLocales,
          localizationsDelegates: AppLocalizations.delegates(version),
          routerConfig: router,
        );
      },
    );
  }
}
