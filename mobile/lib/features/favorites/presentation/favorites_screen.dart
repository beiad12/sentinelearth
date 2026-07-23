import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../data/favorites_repository.dart';

class FavoritesScreen extends ConsumerWidget {
  const FavoritesScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final favoritesAsync = ref.watch(favoritesProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Favorite locations')),
      body: favoritesAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (err, _) => Center(child: Text('Failed to load: $err')),
        data: (favorites) {
          if (favorites.isEmpty) {
            return const Center(child: Padding(padding: EdgeInsets.all(24), child: Text('No favorite locations yet. Add one from the map.')));
          }
          return ListView.builder(
            itemCount: favorites.length,
            itemBuilder: (context, index) {
              final f = favorites[index];
              return ListTile(
                leading: const Icon(Icons.star),
                title: Text(f.label),
                subtitle: Text('${f.lat.toStringAsFixed(3)}, ${f.lng.toStringAsFixed(3)}'),
                trailing: IconButton(
                  icon: const Icon(Icons.delete_outline),
                  onPressed: () async {
                    await ref.read(favoritesRepositoryProvider).remove(f.id);
                    ref.invalidate(favoritesProvider);
                  },
                ),
              );
            },
          );
        },
      ),
    );
  }
}
