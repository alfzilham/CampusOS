import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:go_router/go_router.dart";

import "../../../core/theme/campus_theme.dart";
import "../../../core/widgets/async_panel.dart";
import "../../academic/presentation/academic_async.dart";
import "../data/chat_repository.dart";
import "../domain/chat_models.dart";

class ChatScreen extends ConsumerWidget {
  const ChatScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final value = ref.watch(conversationsProvider);
    final muted = Theme.of(context).extension<CampusColors>()!.muted;
    return Scaffold(
      appBar: AppBar(title: const Text("Pesan")),
      body: academicAsync(
        value: value,
        onRetry: () => ref.invalidate(conversationsProvider),
        errorTitle: "Pesan belum dapat dimuat",
        isEmpty: (items) => items.isEmpty,
        empty: const EmptyPanel(
          title: "Belum ada percakapan",
          body: "Percakapan langsung dan grup kelas Anda akan muncul di sini.",
          icon: Icons.forum_outlined,
        ),
        builder: (items) => RefreshIndicator(
          onRefresh: () async => ref.invalidate(conversationsProvider),
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
            children: [
              Text(
                "Membaca pesan tersedia. Mengirim pesan menunggu izin academic:write.",
                style: TextStyle(color: muted),
              ),
              const SizedBox(height: 12),
              for (final conversation in items) ...[
                _ConversationCard(conversation: conversation),
                const SizedBox(height: 8),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

class _ConversationCard extends StatelessWidget {
  const _ConversationCard({required this.conversation});

  final Conversation conversation;

  @override
  Widget build(BuildContext context) {
    final muted = Theme.of(context).extension<CampusColors>()!.muted;
    return Card(
      clipBehavior: Clip.antiAlias,
      child: ListTile(
        minVerticalPadding: 12,
        leading: CircleAvatar(
          child: Icon(conversation.kind == "class" ? Icons.groups_outlined : Icons.person_outline),
        ),
        title: Text(conversation.title, maxLines: 1, overflow: TextOverflow.ellipsis),
        subtitle: Text(
          conversation.subtitle ??
              (conversation.kind == "class" ? "Grup kelas" : "Percakapan langsung"),
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: TextStyle(color: muted),
        ),
        trailing: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (conversation.unread > 0)
              Badge(
                label: Text("${conversation.unread}"),
                child: const Icon(Icons.chat_bubble_outline),
              ),
            const SizedBox(width: 8),
            const Icon(Icons.chevron_right),
          ],
        ),
        onTap: () => context.push("/app/obrolan/${Uri.encodeComponent(conversation.id)}"),
      ),
    );
  }
}
