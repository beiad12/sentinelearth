import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

/// Bottom navigation shell shared by the five primary tabs. Emergency/AI/detail screens
/// are pushed on top of this shell (full-screen), matching the app's "SOS always one tap
/// away" requirement without cluttering the main tab bar.
class AppShell extends StatelessWidget {
  const AppShell({super.key, required this.navigationShell});

  final StatefulNavigationShell navigationShell;

  static const _tabs = [
    (icon: Icons.dashboard_outlined, selectedIcon: Icons.dashboard, label: 'Dashboard'),
    (icon: Icons.map_outlined, selectedIcon: Icons.map, label: 'Map'),
    (icon: Icons.notifications_outlined, selectedIcon: Icons.notifications, label: 'Alerts'),
    (icon: Icons.menu_book_outlined, selectedIcon: Icons.menu_book, label: 'Guide'),
    (icon: Icons.settings_outlined, selectedIcon: Icons.settings, label: 'Settings'),
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: navigationShell,
      bottomNavigationBar: NavigationBar(
        selectedIndex: navigationShell.currentIndex,
        onDestinationSelected: (index) => navigationShell.goBranch(index, initialLocation: index == navigationShell.currentIndex),
        destinations: _tabs
            .map((t) => NavigationDestination(icon: Icon(t.icon), selectedIcon: Icon(t.selectedIcon), label: t.label))
            .toList(),
      ),
    );
  }
}
