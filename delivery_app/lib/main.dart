import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'core/auth_service.dart';
import 'core/config.dart';
import 'core/l10n.dart';
import 'core/push_service.dart';
import 'core/rider_currency.dart';
import 'core/router.dart';
import 'core/storage.dart';
import 'core/theme.dart';
import 'providers/auth_provider.dart';
import 'providers/core_providers.dart';
import 'providers/data_providers.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await AppStorage.init();
  // Firebase Authentication is the identity provider; never blocks or crashes startup
  // (e.g. iOS is not registered yet → the offline demo login is used instead).
  await FirebaseInit.init();

  final container = ProviderContainer();

  // Push: refresh order data on "new order" pushes, deep-link on tap.
  PushService.onMessage = (data) => refreshOrderData(container.invalidate);
  PushService.onOpen = (data) {
    refreshOrderData(container.invalidate);
    final id = data['order_id']?.toString() ?? '';
    if (id.isNotEmpty) container.read(routerProvider).push('/order/$id');
  };
  // Fire and forget – never block startup on Firebase.
  PushService.init();

  runApp(UncontrolledProviderScope(container: container, child: const DeliveryApp()));

  // Languages and texts managed in the admin panel (built-in texts until / unless they load). Fire and forget.
  RemoteL10n.init();
}

class DeliveryApp extends ConsumerWidget {
  const DeliveryApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final router = ref.watch(routerProvider);
    final locale = ref.watch(localeProvider);
    final themeMode = ref.watch(themeModeProvider);
    // money is shown in the currency of the rider's country (zone → country)
    RiderCurrency.syncForZone(ref.watch(profileProvider.select((p) => p?.zoneId))); // no-op unless the zone changed
    // Rebuilds (and reloads the localizations, so every screen redraws) when the admin languages / texts or the
    // rider's currency arrive — no app restart needed.
    final changes = Listenable.merge([RemoteL10n.version, RiderCurrency.version]);
    return ListenableBuilder(
      listenable: changes,
      builder: (context, _) {
        final version = RemoteL10n.version.value * 1000 + RiderCurrency.version.value;
        // a language switched off in the admin panel → the admin's default language
        final admin = RemoteL10n.languages;
        final code = admin.isEmpty || admin.any((l) => l.code == locale.languageCode) ? locale.languageCode : admin.first.code;
        return MaterialApp.router(
          title: AppConfig.appName,
          debugShowCheckedModeBanner: false,
          scaffoldMessengerKey: scaffoldMessengerKey,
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
