import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/di/providers.dart';
import '../../../core/network/api_client.dart';
import '../domain/favorite_location.dart';

class FavoritesRepository {
  FavoritesRepository(this._apiClient);

  final ApiClient _apiClient;

  Future<List<FavoriteLocation>> fetchAll() async {
    final res = await _apiClient.dio.get('/locations/favorites');
    return (res.data as List).map((e) => FavoriteLocation.fromJson(e as Map<String, dynamic>)).toList();
  }

  Future<void> add({required String label, required double lat, required double lng, int? radiusKm}) {
    return _apiClient.dio.post('/locations/favorites', data: {
      'label': label,
      'lat': lat,
      'lng': lng,
      if (radiusKm != null) 'radiusKm': radiusKm,
    });
  }

  Future<void> remove(String id) => _apiClient.dio.delete('/locations/favorites/$id');
}

final favoritesRepositoryProvider = Provider<FavoritesRepository>(
  (ref) => FavoritesRepository(ref.watch(apiClientProvider)),
);

final favoritesProvider = FutureProvider<List<FavoriteLocation>>(
  (ref) => ref.watch(favoritesRepositoryProvider).fetchAll(),
);
