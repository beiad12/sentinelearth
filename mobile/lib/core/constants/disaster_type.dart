import 'package:flutter/material.dart';

/// Mirrors backend `DisasterType` (src/common/enums/disaster-type.enum.ts) - the string
/// `apiValue` must stay in sync with the backend's enum values.
enum DisasterType {
  earthquake('earthquake', Icons.vibration, Color(0xFF8D6E63)),
  tsunami('tsunami', Icons.waves, Color(0xFF0288D1)),
  hurricane('hurricane', Icons.air, Color(0xFF5E35B1)),
  cyclone('cyclone', Icons.autorenew, Color(0xFF3949AB)),
  tornado('tornado', Icons.warning_amber_rounded, Color(0xFF616161)),
  flood('flood', Icons.water_drop, Color(0xFF1976D2)),
  wildfire('wildfire', Icons.local_fire_department, Color(0xFFE64A19)),
  volcano('volcano', Icons.terrain, Color(0xFFD84315)),
  heatWave('heat_wave', Icons.wb_sunny, Color(0xFFF57C00)),
  coldWave('cold_wave', Icons.ac_unit, Color(0xFF29B6F6)),
  severeThunderstorm('severe_thunderstorm', Icons.flash_on, Color(0xFF546E7A)),
  landslide('landslide', Icons.landscape, Color(0xFF6D4C41));

  const DisasterType(this.apiValue, this.icon, this.color);

  final String apiValue;
  final IconData icon;
  final Color color;

  static DisasterType fromApiValue(String value) =>
      DisasterType.values.firstWhere((t) => t.apiValue == value, orElse: () => DisasterType.earthquake);

  String label(BuildContext context) {
    switch (this) {
      case DisasterType.earthquake:
        return 'Earthquake';
      case DisasterType.tsunami:
        return 'Tsunami';
      case DisasterType.hurricane:
        return 'Hurricane';
      case DisasterType.cyclone:
        return 'Cyclone';
      case DisasterType.tornado:
        return 'Tornado';
      case DisasterType.flood:
        return 'Flood';
      case DisasterType.wildfire:
        return 'Wildfire';
      case DisasterType.volcano:
        return 'Volcano';
      case DisasterType.heatWave:
        return 'Heat Wave';
      case DisasterType.coldWave:
        return 'Cold Wave';
      case DisasterType.severeThunderstorm:
        return 'Severe Thunderstorm';
      case DisasterType.landslide:
        return 'Landslide';
    }
  }
}

/// Matches the dashboard's Green / Yellow / Orange / Red indicator (backend RiskLevel enum).
enum RiskLevel {
  green('green', Color(0xFF2E7D32)),
  yellow('yellow', Color(0xFFF9A825)),
  orange('orange', Color(0xFFEF6C00)),
  red('red', Color(0xFFC62828));

  const RiskLevel(this.apiValue, this.color);

  final String apiValue;
  final Color color;

  static RiskLevel fromApiValue(String value) =>
      RiskLevel.values.firstWhere((r) => r.apiValue == value, orElse: () => RiskLevel.green);
}
