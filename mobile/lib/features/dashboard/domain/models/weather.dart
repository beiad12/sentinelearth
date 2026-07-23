class Weather {
  const Weather({
    required this.tempC,
    required this.feelsLikeC,
    required this.humidity,
    required this.windKph,
    required this.condition,
  });

  final double tempC;
  final double feelsLikeC;
  final int humidity;
  final double windKph;
  final String condition;

  factory Weather.fromJson(Map<String, dynamic> json) => Weather(
        tempC: (json['tempC'] as num).toDouble(),
        feelsLikeC: (json['feelsLikeC'] as num).toDouble(),
        humidity: json['humidity'] as int,
        windKph: (json['windKph'] as num).toDouble(),
        condition: json['condition'] as String,
      );
}
