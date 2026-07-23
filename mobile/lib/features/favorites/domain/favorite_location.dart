class FavoriteLocation {
  const FavoriteLocation({required this.id, required this.label, required this.lat, required this.lng, this.radiusKm});

  final String id;
  final String label;
  final double lat;
  final double lng;
  final int? radiusKm;

  factory FavoriteLocation.fromJson(Map<String, dynamic> json) => FavoriteLocation(
        id: json['id'] as String,
        label: json['label'] as String,
        lat: (json['lat'] as num).toDouble(),
        lng: (json['lng'] as num).toDouble(),
        radiusKm: json['radiusKm'] as int?,
      );
}
