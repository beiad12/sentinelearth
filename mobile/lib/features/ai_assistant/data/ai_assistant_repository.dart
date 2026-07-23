import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../core/di/providers.dart';
import '../../../core/network/api_client.dart';

class AiAssistantRepository {
  AiAssistantRepository(this._apiClient);

  final ApiClient _apiClient;

  Future<String> ask(String question, {double? lat, double? lng}) async {
    final res = await _apiClient.dio.post('/ai/ask', data: {
      'question': question,
      if (lat != null) 'lat': lat,
      if (lng != null) 'lng': lng,
    });
    return res.data['answer'] as String;
  }
}

final aiAssistantRepositoryProvider = Provider<AiAssistantRepository>(
  (ref) => AiAssistantRepository(ref.watch(apiClientProvider)),
);
