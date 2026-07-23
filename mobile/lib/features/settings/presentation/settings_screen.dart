import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../core/constants/disaster_type.dart';
import '../../auth/application/auth_controller.dart';
import '../application/settings_controller.dart';
import '../domain/emergency_contact.dart';

const _kSupportedLanguages = {
  'en': 'English',
  'ar': 'العربية (Arabic)',
  'fr': 'Français (French)',
  'es': 'Español (Spanish)',
  'pt': 'Português (Portuguese)',
  'ja': '日本語 (Japanese)',
  'zh': '中文 (Chinese)',
};

class SettingsScreen extends ConsumerWidget {
  const SettingsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final settingsAsync = ref.watch(settingsControllerProvider);
    final controller = ref.read(settingsControllerProvider.notifier);

    return Scaffold(
      appBar: AppBar(title: const Text('Settings')),
      body: settingsAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (err, _) => Center(child: Text('Failed to load settings: $err')),
        data: (settings) => ListView(
          padding: const EdgeInsets.all(16),
          children: [
            Text('Disaster alert types', style: Theme.of(context).textTheme.titleMedium),
            const SizedBox(height: 4),
            const Text('Leave all unselected to receive alerts for every hazard type.', style: TextStyle(fontSize: 12)),
            const SizedBox(height: 8),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: DisasterType.values.map((type) {
                final selected = settings.subscribedDisasterTypes.contains(type);
                return FilterChip(
                  label: Text(type.label(context)),
                  selected: selected,
                  onSelected: (value) => controller.update((s) {
                    final types = {...s.subscribedDisasterTypes};
                    value ? types.add(type) : types.remove(type);
                    return s.copyWith(subscribedDisasterTypes: types);
                  }),
                );
              }).toList(),
            ),
            const Divider(height: 32),
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              title: const Text('Enable notifications'),
              value: settings.notificationsEnabled,
              onChanged: (value) => controller.update((s) => s.copyWith(notificationsEnabled: value)),
            ),
            Text('Notification distance: ${settings.notificationRadiusKm} km'),
            Slider(
              value: settings.notificationRadiusKm.toDouble(),
              min: 10,
              max: 1000,
              divisions: 99,
              label: '${settings.notificationRadiusKm} km',
              onChanged: (value) => controller.update((s) => s.copyWith(notificationRadiusKm: value.round())),
            ),
            const Divider(height: 32),
            Text('Appearance', style: Theme.of(context).textTheme.titleMedium),
            SegmentedButton<String>(
              segments: const [
                ButtonSegment(value: 'light', label: Text('Light'), icon: Icon(Icons.light_mode)),
                ButtonSegment(value: 'dark', label: Text('Dark'), icon: Icon(Icons.dark_mode)),
                ButtonSegment(value: 'system', label: Text('System'), icon: Icon(Icons.settings_suggest)),
              ],
              selected: {settings.themePreference},
              onSelectionChanged: (value) => controller.update((s) => s.copyWith(themePreference: value.first)),
            ),
            const Divider(height: 32),
            Text('Language', style: Theme.of(context).textTheme.titleMedium),
            const SizedBox(height: 8),
            DropdownButtonFormField<String>(
              initialValue: settings.language,
              items: _kSupportedLanguages.entries
                  .map((e) => DropdownMenuItem(value: e.key, child: Text(e.value)))
                  .toList(),
              onChanged: (value) {
                if (value != null) controller.update((s) => s.copyWith(language: value));
              },
            ),
            const Divider(height: 32),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text('Emergency contacts', style: Theme.of(context).textTheme.titleMedium),
                IconButton(icon: const Icon(Icons.add), onPressed: () => _addContact(context, controller)),
              ],
            ),
            ...settings.emergencyContacts.map(
              (c) => ListTile(
                contentPadding: EdgeInsets.zero,
                title: Text(c.name),
                subtitle: Text(c.phone),
                trailing: IconButton(
                  icon: const Icon(Icons.delete_outline),
                  onPressed: () => controller.update(
                    (s) => s.copyWith(emergencyContacts: s.emergencyContacts.where((e) => e != c).toList()),
                  ),
                ),
              ),
            ),
            const Divider(height: 32),
            ListTile(
              contentPadding: EdgeInsets.zero,
              leading: const Icon(Icons.star_outline),
              title: const Text('Favorite locations'),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => context.push('/favorites'),
            ),
            const SizedBox(height: 24),
            OutlinedButton.icon(
              onPressed: () => ref.read(authControllerProvider.notifier).logout(),
              icon: const Icon(Icons.logout),
              label: const Text('Sign out'),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _addContact(BuildContext context, SettingsController controller) async {
    final nameController = TextEditingController();
    final phoneController = TextEditingController();
    final result = await showDialog<EmergencyContact>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Add emergency contact'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(controller: nameController, decoration: const InputDecoration(labelText: 'Name')),
            TextField(controller: phoneController, decoration: const InputDecoration(labelText: 'Phone'), keyboardType: TextInputType.phone),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context), child: const Text('Cancel')),
          FilledButton(
            onPressed: () {
              if (nameController.text.isEmpty || phoneController.text.isEmpty) return;
              Navigator.pop(context, EmergencyContact(name: nameController.text, phone: phoneController.text));
            },
            child: const Text('Add'),
          ),
        ],
      ),
    );
    if (result != null) {
      controller.update((s) => s.copyWith(emergencyContacts: [...s.emergencyContacts, result]));
    }
  }
}
