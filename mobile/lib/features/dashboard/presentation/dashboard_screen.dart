import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../disasters/application/disasters_providers.dart';
import '../data/dashboard_repository.dart';
import 'widgets/risk_indicator.dart';
import 'widgets/weather_card.dart';

class DashboardScreen extends ConsumerWidget {
  const DashboardScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final riskLevel = ref.watch(riskLevelProvider);
    final weather = ref.watch(weatherProvider);
    final nearby = ref.watch(nearbyDisastersProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('SentinelEarth'),
        actions: [
          IconButton(
            icon: const Icon(Icons.smart_toy_outlined),
            tooltip: 'AI Assistant',
            onPressed: () => context.push('/ai-assistant'),
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () async {
          ref.invalidate(riskLevelProvider);
          ref.invalidate(weatherProvider);
          ref.invalidate(nearbyDisastersProvider);
        },
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            riskLevel.when(
              data: (level) => RiskIndicator(riskLevel: level),
              loading: () => const RiskIndicator(riskLevel: null),
              error: (_, __) => const RiskIndicator(riskLevel: null),
            ),
            const SizedBox(height: 16),
            weather.when(
              data: (w) => WeatherCard(weather: w),
              loading: () => const Card(child: Padding(padding: EdgeInsets.all(24), child: LinearProgressIndicator())),
              error: (_, __) => const WeatherCard(weather: null),
            ),
            const SizedBox(height: 16),
            nearby.when(
              data: (disasters) => _ActiveAlertsCard(count: disasters.length),
              loading: () => const Card(child: Padding(padding: EdgeInsets.all(24), child: LinearProgressIndicator())),
              error: (_, __) => const _ActiveAlertsCard(count: null),
            ),
            const SizedBox(height: 24),
            GridView.count(
              crossAxisCount: 2,
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              crossAxisSpacing: 12,
              mainAxisSpacing: 12,
              childAspectRatio: 1.4,
              children: [
                _QuickNavTile(icon: Icons.map_outlined, label: 'Live Map', onTap: () => context.go('/map')),
                _QuickNavTile(icon: Icons.notifications_active_outlined, label: 'Alerts', onTap: () => context.go('/alerts')),
                _QuickNavTile(icon: Icons.menu_book_outlined, label: 'Safety Guide', onTap: () => context.go('/guide')),
                _QuickNavTile(icon: Icons.settings_outlined, label: 'Settings', onTap: () => context.go('/settings')),
              ],
            ),
          ],
        ),
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => context.push('/emergency'),
        backgroundColor: Theme.of(context).colorScheme.error,
        foregroundColor: Theme.of(context).colorScheme.onError,
        icon: const Icon(Icons.sos),
        label: const Text('SOS'),
      ),
    );
  }
}

class _ActiveAlertsCard extends StatelessWidget {
  const _ActiveAlertsCard({required this.count});

  final int? count;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: ListTile(
        leading: const Icon(Icons.notifications_active),
        title: Text(count == null ? 'Active alerts near you' : '$count active alert${count == 1 ? '' : 's'} near you'),
        subtitle: const Text('Within your notification radius'),
        trailing: const Icon(Icons.chevron_right),
        onTap: () => context.go('/alerts'),
      ),
    );
  }
}

class _QuickNavTile extends StatelessWidget {
  const _QuickNavTile({required this.icon, required this.label, required this.onTap});

  final IconData icon;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: onTap,
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, size: 32),
            const SizedBox(height: 8),
            Text(label, style: Theme.of(context).textTheme.labelLarge),
          ],
        ),
      ),
    );
  }
}
