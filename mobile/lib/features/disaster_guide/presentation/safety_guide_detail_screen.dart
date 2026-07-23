import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../../core/constants/disaster_type.dart';
import '../domain/safety_guide_data.dart';

class SafetyGuideDetailScreen extends StatelessWidget {
  const SafetyGuideDetailScreen({super.key, required this.type});

  final DisasterType type;

  @override
  Widget build(BuildContext context) {
    final guide = kSafetyGuides[type]!;
    return Scaffold(
      appBar: AppBar(title: Text(type.label(context))),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          _Section(icon: Icons.info_outline, title: 'What is happening', child: Text(guide.whatIsHappening)),
          _Section(
            icon: Icons.check_circle_outline,
            title: 'Do immediately',
            child: _BulletList(items: guide.immediateActions),
          ),
          _Section(
            icon: Icons.cancel_outlined,
            title: 'Do NOT',
            child: _BulletList(items: guide.avoidActions),
          ),
          _Section(
            icon: Icons.medical_services_outlined,
            title: 'First aid tips',
            child: _BulletList(items: guide.firstAid),
          ),
          _Section(
            icon: Icons.phone_in_talk_outlined,
            title: 'Emergency contacts',
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('Call your local emergency number: 911 (US/CA), 112 (EU), 999 (UK), 000 (AU), or your country\'s equivalent.'),
                const SizedBox(height: 8),
                FilledButton.icon(
                  onPressed: () => launchUrl(Uri.parse('tel:112')),
                  icon: const Icon(Icons.call),
                  label: const Text('Call emergency services'),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _Section extends StatelessWidget {
  const _Section({required this.icon, required this.title, required this.child});

  final IconData icon;
  final String title;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(children: [Icon(icon, size: 20), const SizedBox(width: 8), Text(title, style: Theme.of(context).textTheme.titleMedium)]),
            const SizedBox(height: 10),
            child,
          ],
        ),
      ),
    );
  }
}

class _BulletList extends StatelessWidget {
  const _BulletList({required this.items});

  final List<String> items;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: items
          .map((item) => Padding(
                padding: const EdgeInsets.only(bottom: 6),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [const Text('•  '), Expanded(child: Text(item))],
                ),
              ))
          .toList(),
    );
  }
}
