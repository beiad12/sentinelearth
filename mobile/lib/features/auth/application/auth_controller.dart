import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../data/auth_repository.dart';
import '../domain/models/app_user.dart';

class AuthController extends StateNotifier<AsyncValue<AppUser?>> {
  AuthController(this._repository) : super(const AsyncValue.loading()) {
    _restore();
  }

  final AuthRepository _repository;

  Future<void> _restore() async {
    state = const AsyncValue.loading();
    state = AsyncValue.data(await _repository.restoreSession());
  }

  Future<void> login(String email, String password) async {
    state = const AsyncValue.loading();
    state = await AsyncValue.guard(() => _repository.loginWithEmail(email, password));
  }

  Future<void> register(String email, String password, {String? displayName}) async {
    state = const AsyncValue.loading();
    state = await AsyncValue.guard(() => _repository.register(email, password, displayName: displayName));
  }

  Future<void> continueAnonymously() async {
    state = const AsyncValue.loading();
    state = await AsyncValue.guard(() => _repository.loginAnonymous());
  }

  Future<void> logout() async {
    await _repository.logout();
    state = const AsyncValue.data(null);
  }
}

final authControllerProvider = StateNotifierProvider<AuthController, AsyncValue<AppUser?>>(
  (ref) => AuthController(ref.watch(authRepositoryProvider)),
);

final isAuthenticatedProvider = Provider<bool>((ref) {
  return ref.watch(authControllerProvider).valueOrNull != null;
});
