import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/di/providers.dart';
import '../../../core/location/location_service.dart';
import '../../../core/network/api_client.dart';
import '../domain/models/weather.dart';

class DashboardRepository {
  DashboardRepository(this._apiClient);

  final ApiClient _apiClient;

  Future<Weather> fetchWeather({required double lat, required double lng}) async {
    final res = await _apiClient.dio.get('/weather/current', queryParameters: {'lat': lat, 'lng': lng});
    return Weather.fromJson(res.data as Map<String, dynamic>);
  }
}

final dashboardRepositoryProvider = Provider<DashboardRepository>(
  (ref) => DashboardRepository(ref.watch(apiClientProvider)),
);

final weatherProvider = FutureProvider((ref) async {
  final position = await ref.watch(currentPositionProvider.future);
  if (position == null) return null;
  return ref.watch(dashboardRepositoryProvider).fetchWeather(lat: position.latitude, lng: position.longitude);
});
