import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../../../core/constants/disaster_type.dart';

/// Browsable list of all 12 hazard types - works fully offline since the content is
/// bundled in the app (see safety_guide_data.dart), not fetched from the network.
class SafetyGuideScreen extends StatelessWidget {
  const SafetyGuideScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Safety Guide')),
      body: ListView.separated(
        padding: const EdgeInsets.all(12),
        itemCount: DisasterType.values.length,
        separatorBuilder: (_, __) => const SizedBox(height: 8),
        itemBuilder: (context, index) {
          final type = DisasterType.values[index];
          return Card(
            child: ListTile(
              leading: CircleAvatar(backgroundColor: type.color.withOpacity(0.15), child: Icon(type.icon, color: type.color)),
              title: Text(type.label(context)),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => context.push('/guide/${type.apiValue}'),
            ),
          );
        },
      ),
    );
  }
}
