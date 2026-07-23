import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';
import 'package:go_router/go_router.dart';
import '../../../core/location/location_service.dart';
import '../../disasters/application/disasters_providers.dart';
import '../../disasters/domain/models/disaster.dart';

class AlertsScreen extends ConsumerWidget {
  const AlertsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final alertsAsync = ref.watch(nearbyDisastersProvider);
    final position = ref.watch(currentPositionProvider).valueOrNull;

    return Scaffold(
      appBar: AppBar(title: const Text('Alerts near you')),
      body: RefreshIndicator(
        onRefresh: () async => ref.invalidate(nearbyDisastersProvider),
        child: alertsAsync.when(
          data: (alerts) {
            if (alerts.isEmpty) {
              return ListView(
                children: const [
                  Padding(
                    padding: EdgeInsets.all(32),
                    child: Center(child: Text('No active alerts within your notification radius. Stay safe!')),
                  ),
                ],
              );
            }
            final sorted = [...alerts]..sort((a, b) => a.eventTime.compareTo(b.eventTime) * -1);
            return ListView.separated(
              padding: const EdgeInsets.all(12),
              itemCount: sorted.length,
              separatorBuilder: (_, __) => const SizedBox(height: 8),
              itemBuilder: (context, index) {
                final d = sorted[index];
                final distance = position == null
                    ? null
                    : Geolocator.distanceBetween(position.latitude, position.longitude, d.lat, d.lng) / 1000;
                return _AlertTile(disaster: d, distanceKm: distance);
              },
            );
          },
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (err, _) => Center(child: Text('Failed to load alerts: $err')),
        ),
      ),
    );
  }
}

class _AlertTile extends StatelessWidget {
  const _AlertTile({required this.disaster, required this.distanceKm});

  final Disaster disaster;
  final double? distanceKm;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: ListTile(
        leading: CircleAvatar(
          backgroundColor: disaster.riskLevel.color.withOpacity(0.15),
          child: Icon(disaster.type.icon, color: disaster.riskLevel.color),
        ),
        title: Text(disaster.title, maxLines: 2, overflow: TextOverflow.ellipsis),
        subtitle: Text(distanceKm == null ? disaster.type.label(context) : '${disaster.type.label(context)} · ${distanceKm!.round()} km away'),
        trailing: const Icon(Icons.chevron_right),
        onTap: () => context.push('/disasters/${disaster.id}', extra: disaster),
      ),
    );
  }
}
