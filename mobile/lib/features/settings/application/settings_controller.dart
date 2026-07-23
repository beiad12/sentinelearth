import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../data/settings_repository.dart';
import '../domain/user_settings.dart';

class SettingsController extends StateNotifier<AsyncValue<UserSettings>> {
  SettingsController(this._repository) : super(const AsyncValue.loading()) {
    _load();
  }

  final SettingsRepository _repository;

  Future<void> _load() async {
    state = await AsyncValue.guard(_repository.fetch);
  }

  Future<void> update(UserSettings Function(UserSettings current) updater) async {
    final current = state.valueOrNull ?? UserSettings.initial();
    final optimistic = updater(current);
    state = AsyncValue.data(optimistic);
    state = await AsyncValue.guard(() => _repository.update(optimistic));
  }
}

final settingsControllerProvider = StateNotifierProvider<SettingsController, AsyncValue<UserSettings>>(
  (ref) => SettingsController(ref.watch(settingsRepositoryProvider)),
);
