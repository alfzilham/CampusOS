import "package:material_ui/material_ui.dart";

import "../theme/campus_theme.dart";

class AsyncPanel extends StatelessWidget {
  const AsyncPanel({
    super.key,
    required this.title,
    required this.body,
    required this.onRetry,
    this.offline = false,
    this.rateLimited = false,
  });

  final String title;
  final String body;
  final VoidCallback onRetry;
  final bool offline;
  final bool rateLimited;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              rateLimited
                  ? Icons.hourglass_empty_rounded
                  : offline
                  ? Icons.wifi_off_rounded
                  : Icons.cloud_off_rounded,
              size: 36,
              color: Theme.of(context).colorScheme.primary,
            ),
            const SizedBox(height: 16),
            Text(title, textAlign: TextAlign.center, style: Theme.of(context).textTheme.titleLarge),
            const SizedBox(height: 8),
            Text(
              body,
              textAlign: TextAlign.center,
              style: TextStyle(color: Theme.of(context).extension<CampusColors>()!.muted),
            ),
            const SizedBox(height: 20),
            FilledButton.icon(
              onPressed: onRetry,
              icon: const Icon(Icons.refresh_rounded),
              label: const Text("Coba lagi"),
            ),
          ],
        ),
      ),
    );
  }
}

class EmptyPanel extends StatelessWidget {
  const EmptyPanel({
    super.key,
    required this.title,
    required this.body,
    this.icon = Icons.inbox_outlined,
  });

  final String title;
  final String body;
  final IconData icon;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 36),
    child: Column(
      children: [
        Icon(icon, size: 36, color: Theme.of(context).colorScheme.primary),
        const SizedBox(height: 12),
        Text(title, textAlign: TextAlign.center, style: Theme.of(context).textTheme.titleMedium),
        const SizedBox(height: 6),
        Text(
          body,
          textAlign: TextAlign.center,
          style: TextStyle(color: Theme.of(context).extension<CampusColors>()!.muted),
        ),
      ],
    ),
  );
}
