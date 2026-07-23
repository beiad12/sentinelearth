import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';
import 'package:go_router/go_router.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../../core/location/location_service.dart';
import '../data/disasters_repository.dart';
import '../domain/models/disaster.dart';

class DisasterDetailScreen extends ConsumerWidget {
  const DisasterDetailScreen({super.key, required this.disaster});

  final Disaster disaster;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final position = ref.watch(currentPositionProvider).valueOrNull;
    final distanceKm = position == null
        ? null
        : Geolocator.distanceBetween(position.latitude, position.longitude, disaster.lat, disaster.lng) / 1000;

    return Scaffold(
      appBar: AppBar(title: Text(disaster.type.label(context))),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Row(
            children: [
              Chip(
                label: Text(disaster.riskLevel.name.toUpperCase()),
                backgroundColor: disaster.riskLevel.color.withOpacity(0.15),
                labelStyle: TextStyle(color: disaster.riskLevel.color, fontWeight: FontWeight.bold),
              ),
              const SizedBox(width: 8),
              Chip(label: Text(disaster.source.toUpperCase())),
            ],
          ),
          const SizedBox(height: 12),
          Text(disaster.title, style: Theme.of(context).textTheme.titleLarge),
          if (disaster.description != null) ...[
            const SizedBox(height: 8),
            Text(disaster.description!),
          ],
          const SizedBox(height: 16),
          if (distanceKm != null)
            _EtaCard(disaster: disaster, distanceKm: distanceKm),
          const SizedBox(height: 16),
          FilledButton.icon(
            onPressed: () => context.push('/guide/${disaster.type.apiValue}'),
            icon: const Icon(Icons.menu_book_outlined),
            label: const Text('View safety guide'),
          ),
          if (disaster.sourceUrl != null) ...[
            const SizedBox(height: 8),
            OutlinedButton.icon(
              onPressed: () => launchUrl(Uri.parse(disaster.sourceUrl!)),
              icon: const Icon(Icons.open_in_new),
              label: const Text('View official source'),
            ),
          ],
        ],
      ),
    );
  }
}

class _EtaCard extends ConsumerWidget {
  const _EtaCard({required this.disaster, required this.distanceKm});

  final Disaster disaster;
  final double distanceKm;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('${distanceKm.round()} km from your location', style: Theme.of(context).textTheme.titleMedium),
            FutureBuilder<int?>(
              future: ref.read(disastersRepositoryProvider).estimateArrivalMinutes(type: disaster.type, distanceKm: distanceKm),
              builder: (context, snapshot) {
                if (!snapshot.hasData || snapshot.data == null) return const SizedBox.shrink();
                final minutes = snapshot.data!;
                final formatted = minutes < 60 ? '$minutes min' : '${(minutes / 60).toStringAsFixed(1)} h';
                return Padding(
                  padding: const EdgeInsets.only(top: 4),
                  child: Text('Estimated arrival: ~$formatted (based on typical travel speed for this hazard type)'),
                );
              },
            ),
          ],
        ),
      ),
    );
  }
}
