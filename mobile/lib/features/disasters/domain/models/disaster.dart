import '../../../../core/constants/disaster_type.dart';

class Disaster {
  const Disaster({
    required this.id,
    required this.source,
    required this.type,
    required this.title,
    required this.description,
    required this.riskLevel,
    required this.magnitude,
    required this.lat,
    required this.lng,
    required this.radiusKm,
    required this.country,
    required this.sourceUrl,
    required this.eventTime,
  });

  final String id;
  final String source;
  final DisasterType type;
  final String title;
  final String? description;
  final RiskLevel riskLevel;
  final double? magnitude;
  final double lat;
  final double lng;
  final double radiusKm;
  final String? country;
  final String? sourceUrl;
  final DateTime eventTime;

  factory Disaster.fromJson(Map<String, dynamic> json) => Disaster(
        id: json['id'] as String,
        source: json['source'] as String,
        type: DisasterType.fromApiValue(json['type'] as String),
        title: json['title'] as String,
        description: json['description'] as String?,
        riskLevel: RiskLevel.fromApiValue(json['riskLevel'] as String),
        magnitude: (json['magnitude'] as num?)?.toDouble(),
        lat: (json['lat'] as num).toDouble(),
        lng: (json['lng'] as num).toDouble(),
        radiusKm: (json['radiusKm'] as num).toDouble(),
        country: json['country'] as String?,
        sourceUrl: json['sourceUrl'] as String?,
        eventTime: DateTime.parse(json['eventTime'] as String),
      );
}
