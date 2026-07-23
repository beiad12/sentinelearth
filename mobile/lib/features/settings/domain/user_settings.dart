import '../../../core/constants/disaster_type.dart';
import 'emergency_contact.dart';

class UserSettings {
  const UserSettings({
    required this.subscribedDisasterTypes,
    required this.notificationRadiusKm,
    required this.notificationsEnabled,
    required this.language,
    required this.themePreference,
    required this.emergencyContacts,
  });

  final Set<DisasterType> subscribedDisasterTypes;
  final int notificationRadiusKm;
  final bool notificationsEnabled;
  final String language;
  final String themePreference; // 'light' | 'dark' | 'system'
  final List<EmergencyContact> emergencyContacts;

  factory UserSettings.fromJson(Map<String, dynamic> json) => UserSettings(
        subscribedDisasterTypes: ((json['subscribedDisasterTypes'] as List?) ?? [])
            .map((e) => DisasterType.fromApiValue(e as String))
            .toSet(),
        notificationRadiusKm: json['notificationRadiusKm'] as int? ?? 100,
        notificationsEnabled: json['notificationsEnabled'] as bool? ?? true,
        language: json['language'] as String? ?? 'en',
        themePreference: json['themePreference'] as String? ?? 'system',
        emergencyContacts: ((json['emergencyContacts'] as List?) ?? [])
            .map((e) => EmergencyContact.fromJson(e as Map<String, dynamic>))
            .toList(),
      );

  UserSettings copyWith({
    Set<DisasterType>? subscribedDisasterTypes,
    int? notificationRadiusKm,
    bool? notificationsEnabled,
    String? language,
    String? themePreference,
    List<EmergencyContact>? emergencyContacts,
  }) {
    return UserSettings(
      subscribedDisasterTypes: subscribedDisasterTypes ?? this.subscribedDisasterTypes,
      notificationRadiusKm: notificationRadiusKm ?? this.notificationRadiusKm,
      notificationsEnabled: notificationsEnabled ?? this.notificationsEnabled,
      language: language ?? this.language,
      themePreference: themePreference ?? this.themePreference,
      emergencyContacts: emergencyContacts ?? this.emergencyContacts,
    );
  }

  static UserSettings initial() => const UserSettings(
        subscribedDisasterTypes: {},
        notificationRadiusKm: 100,
        notificationsEnabled: true,
        language: 'en',
        themePreference: 'system',
        emergencyContacts: [],
      );
}
