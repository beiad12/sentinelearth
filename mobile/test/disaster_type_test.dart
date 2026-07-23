import 'package:flutter_test/flutter_test.dart';
import 'package:sentinelearth/core/constants/disaster_type.dart';

void main() {
  group('DisasterType.fromApiValue', () {
    test('maps every backend enum value to the matching Dart enum', () {
      const expected = {
        'earthquake': DisasterType.earthquake,
        'tsunami': DisasterType.tsunami,
        'hurricane': DisasterType.hurricane,
        'cyclone': DisasterType.cyclone,
        'tornado': DisasterType.tornado,
        'flood': DisasterType.flood,
        'wildfire': DisasterType.wildfire,
        'volcano': DisasterType.volcano,
        'heat_wave': DisasterType.heatWave,
        'cold_wave': DisasterType.coldWave,
        'severe_thunderstorm': DisasterType.severeThunderstorm,
        'landslide': DisasterType.landslide,
      };

      for (final entry in expected.entries) {
        expect(DisasterType.fromApiValue(entry.key), entry.value, reason: 'for "${entry.key}"');
      }
    });

    test('falls back to earthquake for an unknown value rather than throwing', () {
      expect(DisasterType.fromApiValue('made_up_type'), DisasterType.earthquake);
    });
  });

  group('RiskLevel.fromApiValue', () {
    test('maps all four risk levels', () {
      expect(RiskLevel.fromApiValue('green'), RiskLevel.green);
      expect(RiskLevel.fromApiValue('yellow'), RiskLevel.yellow);
      expect(RiskLevel.fromApiValue('orange'), RiskLevel.orange);
      expect(RiskLevel.fromApiValue('red'), RiskLevel.red);
    });
  });
}
