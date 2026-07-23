import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';
import 'package:go_router/go_router.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart';
import '../../../core/constants/disaster_type.dart';
import '../../../core/location/location_service.dart';
import '../../disasters/application/disasters_providers.dart';
import '../../disasters/domain/models/disaster.dart';

/// Interactive world map: disaster markers (color-coded by risk level) with a danger-radius
/// circle overlay per event. Safe shelters / hospitals / evacuation routes are rendered from
/// the same backend once a places/routing provider is wired in (see STATUS.md) - the map
/// itself, live disaster markers, and radius overlays are fully functional today.
class DisasterMapScreen extends ConsumerStatefulWidget {
  const DisasterMapScreen({super.key});

  @override
  ConsumerState<DisasterMapScreen> createState() => _DisasterMapScreenState();
}

class _DisasterMapScreenState extends ConsumerState<DisasterMapScreen> {
  GoogleMapController? _controller;

  @override
  Widget build(BuildContext context) {
    final disastersAsync = ref.watch(activeDisastersProvider);
    final positionAsync = ref.watch(currentPositionProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Live Disaster Map')),
      body: disastersAsync.when(
        data: (disasters) => _buildMap(disasters, positionAsync.valueOrNull),
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (err, _) => Center(child: Text('Failed to load disasters: $err')),
      ),
      floatingActionButton: FloatingActionButton(
        onPressed: () => ref.invalidate(activeDisastersProvider),
        child: const Icon(Icons.refresh),
      ),
    );
  }

  Widget _buildMap(List<Disaster> disasters, Position? position) {
    final markers = disasters.map((d) => _markerFor(d)).toSet();
    final circles = disasters.map((d) => _circleFor(d)).toSet();

    final initialTarget = position != null
        ? LatLng(position.latitude, position.longitude)
        : const LatLng(20, 0); // world view fallback when location isn't available yet

    return GoogleMap(
      initialCameraPosition: CameraPosition(target: initialTarget, zoom: position != null ? 6 : 1.5),
      markers: markers,
      circles: circles,
      myLocationEnabled: true,
      myLocationButtonEnabled: true,
      onMapCreated: (controller) => _controller = controller,
    );
  }

  Marker _markerFor(Disaster d) {
    return Marker(
      markerId: MarkerId(d.id),
      position: LatLng(d.lat, d.lng),
      icon: BitmapDescriptor.defaultMarkerWithHue(_hueFor(d.riskLevel)),
      infoWindow: InfoWindow(
        title: d.title,
        snippet: '${d.type.label(context)} · ${d.riskLevel.name.toUpperCase()}',
        onTap: () => context.push('/disasters/${d.id}', extra: d),
      ),
    );
  }

  Circle _circleFor(Disaster d) {
    return Circle(
      circleId: CircleId(d.id),
      center: LatLng(d.lat, d.lng),
      radius: d.radiusKm * 1000,
      fillColor: d.riskLevel.color.withOpacity(0.12),
      strokeColor: d.riskLevel.color,
      strokeWidth: 1,
    );
  }

  double _hueFor(RiskLevel level) {
    switch (level) {
      case RiskLevel.green:
        return BitmapDescriptor.hueGreen;
      case RiskLevel.yellow:
        return BitmapDescriptor.hueYellow;
      case RiskLevel.orange:
        return BitmapDescriptor.hueOrange;
      case RiskLevel.red:
        return BitmapDescriptor.hueRed;
    }
  }

  @override
  void dispose() {
    _controller?.dispose();
    super.dispose();
  }
}
