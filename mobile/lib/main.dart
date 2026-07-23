import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'app.dart';
import 'core/notifications/push_notification_service.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  try {
    // Requires platform config files (google-services.json / GoogleService-Info.plist)
    // from a real Firebase project - see README for setup. Push notifications simply
    // stay disabled without them rather than crashing the app.
    await Firebase.initializeApp();
  } catch (error) {
    debugPrint('Firebase init skipped/failed (expected without project config): $error');
  }

  final container = ProviderContainer();
  try {
    await container.read(pushNotificationServiceProvider).initialize();
  } catch (error) {
    debugPrint('Push notification setup skipped: $error');
  }

  runApp(UncontrolledProviderScope(container: container, child: const SentinelEarthApp()));
}
