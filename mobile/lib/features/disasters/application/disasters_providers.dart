import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/location/location_service.dart';
import '../data/disasters_repository.dart';
import '../domain/models/disaster.dart';

/// Active disasters, refreshed on demand (screens call `ref.invalidate(activeDisastersProvider)`
/// or rely on the periodic refresh in DashboardScreen/MapScreen).
final activeDisastersProvider = FutureProvider<List<Disaster>>((ref) async {
  return ref.watch(disastersRepositoryProvider).fetchActive();
});

/// Active disasters within the user's own notification radius of their current position.
final nearbyDisastersProvider = FutureProvider<List<Disaster>>((ref) async {
  final position = await ref.watch(currentPositionProvider.future);
  if (position == null) return const [];
  return ref.watch(disastersRepositoryProvider).fetchActive(
        lat: position.latitude,
        lng: position.longitude,
        radiusKm: 500,
      );
});

final riskLevelProvider = FutureProvider((ref) async {
  final position = await ref.watch(currentPositionProvider.future);
  if (position == null) return null;
  return ref.watch(disastersRepositoryProvider).fetchRiskLevel(lat: position.latitude, lng: position.longitude);
});
