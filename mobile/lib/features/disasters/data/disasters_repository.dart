import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/constants/disaster_type.dart';
import '../../../core/di/providers.dart';
import '../../../core/network/api_client.dart';
import '../domain/models/disaster.dart';

class DisastersRepository {
  DisastersRepository(this._apiClient);

  final ApiClient _apiClient;

  Future<List<Disaster>> fetchActive({
    DisasterType? type,
    double? lat,
    double? lng,
    double? radiusKm,
  }) async {
    final res = await _apiClient.dio.get('/disasters', queryParameters: {
      if (type != null) 'type': type.apiValue,
      if (lat != null) 'lat': lat,
      if (lng != null) 'lng': lng,
      if (radiusKm != null) 'radiusKm': radiusKm,
    });
    return (res.data as List).map((e) => Disaster.fromJson(e as Map<String, dynamic>)).toList();
  }

  Future<RiskLevel> fetchRiskLevel({required double lat, required double lng, double radiusKm = 200}) async {
    final res = await _apiClient.dio.get('/disasters/risk-level', queryParameters: {
      'lat': lat,
      'lng': lng,
      'radiusKm': radiusKm,
    });
    return RiskLevel.fromApiValue(res.data['riskLevel'] as String);
  }

  Future<int?> estimateArrivalMinutes({required DisasterType type, required double distanceKm}) async {
    final res = await _apiClient.dio.get('/alerts/eta', queryParameters: {
      'type': type.apiValue,
      'distanceKm': distanceKm,
    });
    final eta = res.data['etaMinutes'];
    return eta == null ? null : (eta as num).round();
  }
}

final disastersRepositoryProvider = Provider<DisastersRepository>(
  (ref) => DisastersRepository(ref.watch(apiClientProvider)),
);
