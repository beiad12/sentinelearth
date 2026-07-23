import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'core/routing/app_router.dart';
import 'core/theme/app_theme.dart';
import 'features/settings/application/settings_controller.dart';

/// Supported locales - matches the arb files under lib/l10n/. Run `flutter gen-l10n`
/// (or `flutter pub get`, which triggers it automatically via l10n.yaml) to generate
/// AppLocalizations, then add `AppLocalizations.delegate` below and start replacing
/// hardcoded strings with `AppLocalizations.of(context)!.xxx` - see STATUS.md.
const _supportedLocales = [
  Locale('en'),
  Locale('ar'),
  Locale('fr'),
  Locale('es'),
  Locale('pt'),
  Locale('ja'),
  Locale('zh'),
];

class SentinelEarthApp extends ConsumerWidget {
  const SentinelEarthApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final router = ref.watch(appRouterProvider);
    final themePreference = ref.watch(settingsControllerProvider).valueOrNull?.themePreference ?? 'system';

    return MaterialApp.router(
      title: 'SentinelEarth',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light(),
      darkTheme: AppTheme.dark(),
      themeMode: switch (themePreference) {
        'light' => ThemeMode.light,
        'dark' => ThemeMode.dark,
        _ => ThemeMode.system,
      },
      localizationsDelegates: const [
        GlobalMaterialLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
      ],
      supportedLocales: _supportedLocales,
      routerConfig: router,
    );
  }
}
