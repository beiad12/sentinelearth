import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/di/providers.dart';
import '../../../core/network/api_client.dart';
import '../../../core/network/token_storage.dart';
import '../domain/models/app_user.dart';

/// Talks to the backend's /auth/* endpoints (src/modules/auth in the NestJS backend).
/// Google/Apple sign-in first obtain a Firebase ID token on-device, then this repository
/// exchanges it the same way email/password does - see AuthController for the flow.
class AuthRepository {
  AuthRepository(this._apiClient, this._tokenStorage);

  final ApiClient _apiClient;
  final TokenStorage _tokenStorage;

  Future<AppUser> loginWithEmail(String email, String password) async {
    final res = await _apiClient.dio.post('/auth/login', data: {'email': email, 'password': password});
    return _persistAndParse(res.data as Map<String, dynamic>);
  }

  Future<AppUser> register(String email, String password, {String? displayName}) async {
    final res = await _apiClient.dio.post(
      '/auth/register',
      data: {'email': email, 'password': password, if (displayName != null) 'displayName': displayName},
    );
    return _persistAndParse(res.data as Map<String, dynamic>);
  }

  Future<AppUser> loginAnonymous() async {
    final res = await _apiClient.dio.post('/auth/anonymous');
    return _persistAndParse(res.data as Map<String, dynamic>);
  }

  /// [idToken] is the Firebase ID token obtained from a native Google/Apple sign-in flow.
  Future<AppUser> loginSocial(String idToken) async {
    final res = await _apiClient.dio.post('/auth/social', data: {'idToken': idToken});
    return _persistAndParse(res.data as Map<String, dynamic>);
  }

  Future<void> logout() => _tokenStorage.clear();

  Future<AppUser?> restoreSession() async {
    final token = await _tokenStorage.readAccessToken();
    if (token == null) return null;
    try {
      final res = await _apiClient.dio.get('/users/me');
      return AppUser.fromJson(res.data as Map<String, dynamic>);
    } catch (_) {
      await _tokenStorage.clear();
      return null;
    }
  }

  Future<AppUser> _persistAndParse(Map<String, dynamic> data) async {
    await _tokenStorage.saveTokens(
      accessToken: data['accessToken'] as String,
      refreshToken: data['refreshToken'] as String,
    );
    return AppUser.fromJson(data['user'] as Map<String, dynamic>);
  }
}

final authRepositoryProvider = Provider<AuthRepository>(
  (ref) => AuthRepository(ref.watch(apiClientProvider), ref.watch(tokenStorageProvider)),
);
