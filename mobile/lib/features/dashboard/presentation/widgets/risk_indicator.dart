import 'package:flutter/material.dart';
import '../../../../core/constants/disaster_type.dart';

class RiskIndicator extends StatelessWidget {
  const RiskIndicator({super.key, required this.riskLevel});

  final RiskLevel? riskLevel;

  @override
  Widget build(BuildContext context) {
    final level = riskLevel ?? RiskLevel.green;
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 20, horizontal: 20),
      decoration: BoxDecoration(
        color: level.color.withOpacity(0.14),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: level.color, width: 1.5),
      ),
      child: Row(
        children: [
          Container(width: 14, height: 14, decoration: BoxDecoration(color: level.color, shape: BoxShape.circle)),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(_label(level), style: Theme.of(context).textTheme.titleMedium?.copyWith(color: level.color, fontWeight: FontWeight.bold)),
                Text(_description(level), style: Theme.of(context).textTheme.bodySmall),
              ],
            ),
          ),
        ],
      ),
    );
  }

  String _label(RiskLevel level) {
    switch (level) {
      case RiskLevel.green:
        return 'Low risk near you';
      case RiskLevel.yellow:
        return 'Elevated risk near you';
      case RiskLevel.orange:
        return 'High risk near you';
      case RiskLevel.red:
        return 'Severe risk near you';
    }
  }

  String _description(RiskLevel level) {
    switch (level) {
      case RiskLevel.green:
        return 'No significant active hazards reported within 200km.';
      case RiskLevel.yellow:
        return 'A moderate hazard is active nearby - stay informed.';
      case RiskLevel.orange:
        return 'A serious hazard is active nearby - review the safety guide.';
      case RiskLevel.red:
        return 'A severe hazard is active nearby - follow official guidance now.';
    }
  }
}
