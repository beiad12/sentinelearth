import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:vibration/vibration.dart';

/// Wires Firebase Cloud Messaging to a local notification so alerts show on the lock
/// screen even in the foreground, with a dedicated high-importance/critical channel so
/// "critical" alerts (see backend FcmService) can bypass Do Not Disturb where the OS allows it.
class PushNotificationService {
  PushNotificationService(this._plugin);

  final FlutterLocalNotificationsPlugin _plugin;

  static const _defaultChannel = AndroidNotificationChannel(
    'sentinelearth_default',
    'SentinelEarth Alerts',
    description: 'Disaster alerts near your location',
    importance: Importance.high,
  );

  static const _criticalChannel = AndroidNotificationChannel(
    'sentinelearth_critical',
    'SentinelEarth Critical Alerts',
    description: 'Life-threatening disaster alerts - overrides silent mode where supported',
    importance: Importance.max,
    playSound: true,
    sound: RawResourceAndroidNotificationSound('critical_alarm'),
  );

  Future<void> initialize() async {
    const androidInit = AndroidInitializationSettings('@mipmap/ic_launcher');
    const iosInit = DarwinInitializationSettings(requestCriticalPermission: true);
    await _plugin.initialize(const InitializationSettings(android: androidInit, iOS: iosInit));

    final androidPlugin = _plugin.resolvePlatformSpecificImplementation<AndroidFlutterLocalNotificationsPlugin>();
    await androidPlugin?.createNotificationChannel(_defaultChannel);
    await androidPlugin?.createNotificationChannel(_criticalChannel);

    await FirebaseMessaging.instance.requestPermission(alert: true, badge: true, sound: true, criticalAlert: true);

    FirebaseMessaging.onMessage.listen(_showForegroundNotification);
  }

  Future<void> _showForegroundNotification(RemoteMessage message) async {
    final critical = message.data['riskLevel'] == 'red';
    if (critical && (await Vibration.hasVibrator() ?? false)) {
      Vibration.vibrate(pattern: [0, 400, 200, 400]);
    }

    final channel = critical ? _criticalChannel : _defaultChannel;
    await _plugin.show(
      message.hashCode,
      message.notification?.title ?? 'SentinelEarth Alert',
      message.notification?.body,
      NotificationDetails(
        android: AndroidNotificationDetails(channel.id, channel.name, channelDescription: channel.description, importance: channel.importance, priority: Priority.high),
        iOS: const DarwinNotificationDetails(interruptionLevel: InterruptionLevel.timeSensitive),
      ),
    );
  }

  Future<String?> currentToken() => FirebaseMessaging.instance.getToken();
}

final pushNotificationServiceProvider = Provider<PushNotificationService>(
  (ref) => PushNotificationService(FlutterLocalNotificationsPlugin()),
);
