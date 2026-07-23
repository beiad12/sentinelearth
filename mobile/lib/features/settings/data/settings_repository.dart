import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/di/providers.dart';
import '../../../core/network/api_client.dart';
import '../domain/user_settings.dart';

class SettingsRepository {
  SettingsRepository(this._apiClient);

  final ApiClient _apiClient;

  Future<UserSettings> fetch() async {
    final res = await _apiClient.dio.get('/users/me');
    return UserSettings.fromJson(res.data as Map<String, dynamic>);
  }

  Future<UserSettings> update(UserSettings settings) async {
    final res = await _apiClient.dio.patch('/users/me', data: {
      'subscribedDisasterTypes': settings.subscribedDisasterTypes.map((t) => t.apiValue).toList(),
      'notificationRadiusKm': settings.notificationRadiusKm,
      'notificationsEnabled': settings.notificationsEnabled,
      'language': settings.language,
      'themePreference': settings.themePreference,
      'emergencyContacts': settings.emergencyContacts.map((c) => c.toJson()).toList(),
    });
    return UserSettings.fromJson(res.data as Map<String, dynamic>);
  }

  Future<void> registerDevice(String fcmToken) => _apiClient.dio.post('/users/me/device', data: {'fcmToken': fcmToken});
}

final settingsRepositoryProvider = Provider<SettingsRepository>(
  (ref) => SettingsRepository(ref.watch(apiClientProvider)),
);
