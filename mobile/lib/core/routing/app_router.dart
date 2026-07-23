import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../features/ai_assistant/presentation/ai_assistant_screen.dart';
import '../../features/alerts/presentation/alerts_screen.dart';
import '../../features/auth/application/auth_controller.dart';
import '../../features/auth/presentation/login_screen.dart';
import '../../features/dashboard/presentation/dashboard_screen.dart';
import '../../features/disaster_guide/presentation/safety_guide_detail_screen.dart';
import '../../features/disaster_guide/presentation/safety_guide_screen.dart';
import '../../features/disasters/domain/models/disaster.dart';
import '../../features/disasters/presentation/disaster_detail_screen.dart';
import '../../features/emergency/presentation/emergency_screen.dart';
import '../../features/favorites/presentation/favorites_screen.dart';
import '../../features/map/presentation/disaster_map_screen.dart';
import '../../features/settings/presentation/settings_screen.dart';
import '../constants/disaster_type.dart';
import 'app_shell.dart';

final _rootNavigatorKey = GlobalKey<NavigatorState>();

final appRouterProvider = Provider<GoRouter>((ref) {
  return GoRouter(
    navigatorKey: _rootNavigatorKey,
    initialLocation: '/',
    refreshListenable: _AuthListenable(ref),
    redirect: (context, state) {
      final isAuthenticated = ref.read(isAuthenticatedProvider);
      final isLoggingIn = state.matchedLocation == '/login';
      if (!isAuthenticated && !isLoggingIn) return '/login';
      if (isAuthenticated && isLoggingIn) return '/';
      return null;
    },
    routes: [
      GoRoute(path: '/login', builder: (context, state) => const LoginScreen()),
      StatefulShellRoute.indexedStack(
        builder: (context, state, navigationShell) => AppShell(navigationShell: navigationShell),
        branches: [
          StatefulShellBranch(routes: [GoRoute(path: '/', builder: (context, state) => const DashboardScreen())]),
          StatefulShellBranch(routes: [GoRoute(path: '/map', builder: (context, state) => const DisasterMapScreen())]),
          StatefulShellBranch(routes: [GoRoute(path: '/alerts', builder: (context, state) => const AlertsScreen())]),
          StatefulShellBranch(routes: [
            GoRoute(
              path: '/guide',
              builder: (context, state) => const SafetyGuideScreen(),
              routes: [
                GoRoute(
                  path: ':type',
                  builder: (context, state) =>
                      SafetyGuideDetailScreen(type: DisasterType.fromApiValue(state.pathParameters['type']!)),
                ),
              ],
            ),
          ]),
          StatefulShellBranch(routes: [GoRoute(path: '/settings', builder: (context, state) => const SettingsScreen())]),
        ],
      ),
      GoRoute(
        path: '/disasters/:id',
        parentNavigatorKey: _rootNavigatorKey,
        builder: (context, state) => DisasterDetailScreen(disaster: state.extra as Disaster),
      ),
      GoRoute(
        path: '/ai-assistant',
        parentNavigatorKey: _rootNavigatorKey,
        builder: (context, state) => const AiAssistantScreen(),
      ),
      GoRoute(
        path: '/emergency',
        parentNavigatorKey: _rootNavigatorKey,
        builder: (context, state) => const EmergencyScreen(),
      ),
      GoRoute(
        path: '/favorites',
        parentNavigatorKey: _rootNavigatorKey,
        builder: (context, state) => const FavoritesScreen(),
      ),
    ],
  );
});

/// Bridges Riverpod's auth state into go_router's Listenable-based refresh mechanism,
/// so the router re-evaluates `redirect` whenever sign-in/out happens.
class _AuthListenable extends ChangeNotifier {
  _AuthListenable(this._ref) {
    _ref.listen(authControllerProvider, (_, __) => notifyListeners());
  }

  final Ref _ref;
}
