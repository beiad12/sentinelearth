import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter_compass/flutter_compass.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:share_plus/share_plus.dart';
import 'package:torch_light/torch_light.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:vibration/vibration.dart';
import '../../../core/location/location_service.dart';
import '../../settings/application/settings_controller.dart';

/// One-tap Emergency Mode: share GPS location, SOS message to emergency contacts,
/// compass, flashlight, and on-screen medical info - all usable with a weak/offline
/// connection except the SMS/location share itself, which needs at least cell signal.
class EmergencyScreen extends ConsumerStatefulWidget {
  const EmergencyScreen({super.key});

  @override
  ConsumerState<EmergencyScreen> createState() => _EmergencyScreenState();
}

class _EmergencyScreenState extends ConsumerState<EmergencyScreen> {
  bool _torchOn = false;
  bool _sosActive = false;

  Future<void> _toggleTorch() async {
    try {
      if (_torchOn) {
        await TorchLight.disableTorch();
      } else {
        await TorchLight.enableTorch();
      }
      setState(() => _torchOn = !_torchOn);
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Flashlight unavailable on this device')));
      }
    }
  }

  Future<void> _triggerSos() async {
    setState(() => _sosActive = true);
    if (await Vibration.hasVibrator() ?? false) {
      Vibration.vibrate(pattern: [0, 500, 200, 500, 200, 500]);
    }

    final position = await ref.read(locationServiceProvider).getCurrentPosition();
    final locationText = position != null
        ? 'https://maps.google.com/?q=${position.latitude},${position.longitude}'
        : 'location unavailable';

    final contacts = ref.read(settingsControllerProvider).valueOrNull?.emergencyContacts ?? const [];
    final message = 'SOS - I need help. My current location: $locationText (sent via SentinelEarth)';

    if (contacts.isEmpty) {
      await Share.share(message);
    } else {
      final numbers = contacts.map((c) => c.phone).join(',');
      await launchUrl(Uri.parse('sms:$numbers?body=${Uri.encodeComponent(message)}'));
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Emergency Mode'), backgroundColor: Theme.of(context).colorScheme.errorContainer),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Center(
            child: GestureDetector(
              onTap: _triggerSos,
              child: Container(
                width: 160,
                height: 160,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: _sosActive ? Colors.red : Colors.red.shade600,
                  boxShadow: [BoxShadow(color: Colors.red.withOpacity(0.4), blurRadius: 24, spreadRadius: 4)],
                ),
                alignment: Alignment.center,
                child: const Text('SOS', style: TextStyle(color: Colors.white, fontSize: 36, fontWeight: FontWeight.bold)),
              ),
            ),
          ),
          const SizedBox(height: 8),
          Center(
            child: Text(
              _sosActive ? 'Location shared. Stay calm and follow the safety guide.' : 'Tap SOS to share your location and alert your emergency contacts',
              textAlign: TextAlign.center,
              style: Theme.of(context).textTheme.bodyMedium,
            ),
          ),
          const SizedBox(height: 24),
          Row(
            children: [
              Expanded(
                child: _ToolCard(
                  icon: _torchOn ? Icons.flashlight_off : Icons.flashlight_on,
                  label: _torchOn ? 'Turn off light' : 'Flashlight',
                  onTap: _toggleTorch,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: _ToolCard(
                  icon: Icons.campaign,
                  label: 'Whistle',
                  onTap: () => _EmergencyWhistleSheet.show(context),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          const _CompassCard(),
          const SizedBox(height: 12),
          const _MedicalInfoCard(),
        ],
      ),
    );
  }
}

class _ToolCard extends StatelessWidget {
  const _ToolCard({required this.icon, required this.label, required this.onTap});

  final IconData icon;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 20),
          child: Column(children: [Icon(icon, size: 32), const SizedBox(height: 8), Text(label)]),
        ),
      ),
    );
  }
}

class _CompassCard extends StatelessWidget {
  const _CompassCard();

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: StreamBuilder<CompassEvent>(
          stream: FlutterCompass.events,
          builder: (context, snapshot) {
            final heading = snapshot.data?.heading;
            return Row(
              children: [
                Transform.rotate(
                  angle: heading == null ? 0 : -heading * (math.pi / 180),
                  child: const Icon(Icons.navigation, size: 40, color: Colors.redAccent),
                ),
                const SizedBox(width: 16),
                Text(heading == null ? 'Compass unavailable' : '${heading.round()}° from North'),
              ],
            );
          },
        ),
      ),
    );
  }
}

class _MedicalInfoCard extends ConsumerWidget {
  const _MedicalInfoCard();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final settings = ref.watch(settingsControllerProvider).valueOrNull;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Medical info', style: Theme.of(context).textTheme.titleMedium),
            const SizedBox(height: 8),
            if (settings == null || settings.emergencyContacts.isEmpty)
              const Text('Add emergency contacts and medical notes in Settings so they are ready here offline.')
            else
              ...settings.emergencyContacts.map((c) => Text('${c.name}: ${c.phone}')),
          ],
        ),
      ),
    );
  }
}

class _EmergencyWhistleSheet {
  static void show(BuildContext context) {
    showModalBottomSheet(
      context: context,
      builder: (context) => Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.campaign, size: 48),
            const SizedBox(height: 12),
            const Text('Emergency whistle plays a loud tone to help rescuers locate you.'),
            const SizedBox(height: 16),
            FilledButton(
              onPressed: () {
                // Playing the actual tone requires bundling an audio asset + an audio
                // player package (e.g. audioplayers) - see STATUS.md for what's wired
                // up vs. left as a follow-up here.
                Navigator.of(context).pop();
              },
              child: const Text('Close'),
            ),
          ],
        ),
      ),
    );
  }
}
