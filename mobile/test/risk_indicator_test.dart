import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sentinelearth/core/constants/disaster_type.dart';
import 'package:sentinelearth/features/dashboard/presentation/widgets/risk_indicator.dart';

void main() {
  testWidgets('RiskIndicator shows the "severe" copy for red risk level', (tester) async {
    await tester.pumpWidget(const MaterialApp(home: Scaffold(body: RiskIndicator(riskLevel: RiskLevel.red))));

    expect(find.text('Severe risk near you'), findsOneWidget);
  });

  testWidgets('RiskIndicator defaults to green/low-risk copy when no data is available yet', (tester) async {
    await tester.pumpWidget(const MaterialApp(home: Scaffold(body: RiskIndicator(riskLevel: null))));

    expect(find.text('Low risk near you'), findsOneWidget);
  });
}
