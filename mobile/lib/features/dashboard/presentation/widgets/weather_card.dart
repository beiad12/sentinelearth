import 'package:flutter/material.dart';
import '../../domain/models/weather.dart';

class WeatherCard extends StatelessWidget {
  const WeatherCard({super.key, required this.weather});

  final Weather? weather;

  @override
  Widget build(BuildContext context) {
    final w = weather;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: w == null
            ? const Row(children: [Icon(Icons.cloud_off), SizedBox(width: 12), Text('Weather unavailable')])
            : Row(
                children: [
                  const Icon(Icons.wb_sunny_outlined, size: 36),
                  const SizedBox(width: 16),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('${w.tempC.round()}°C · ${w.condition}', style: Theme.of(context).textTheme.titleMedium),
                        Text(
                          'Feels like ${w.feelsLikeC.round()}°C · Humidity ${w.humidity}% · Wind ${w.windKph.round()} km/h',
                          style: Theme.of(context).textTheme.bodySmall,
                        ),
                      ],
                    ),
                  ),
                ],
              ),
      ),
    );
  }
}
