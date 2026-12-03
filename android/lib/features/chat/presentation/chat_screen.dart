import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:go_router/go_router.dart";
import "package:intl/intl.dart";

import "../../../core/widgets/async_panel.dart";
import "../../../core/theme/campus_theme.dart";
import "../../auth/presentation/auth_controller.dart";
import "../data/demo_chat_controller.dart";
import "../domain/chat_conversation.dart";

class ChatScreen extends ConsumerStatefulWidget {
  const ChatScreen({super.key});

  @override
  ConsumerState<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends ConsumerState<ChatScreen> {
  final _searchController = TextEditingController();

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (!ref.watch(authControllerProvider).isDemo) {
      return Scaffold(
        appBar: AppBar(title: const Text("Obrolan")),
        body: const EmptyPanel(
          title: "Pesan belum tersedia",
          body: "API percakapan belum tersedia. Contoh obrolan hanya muncul dalam mode demo dan tidak dikirim ke siapa pun.",
          icon: Icons.forum_outlined,
        ),
      );
    }

    final conversations = ref.watch(demoChatControllerProvider);
    final query = _searchController.text.trim().toLowerCase();
    final shown =
        conversations
            .where(
              (conversation) =>
                  query.isEmpty ||
                  conversation.name.toLowerCase().contains(query) ||
                  conversation.preview.toLowerCase().contains(query),
            )
            .toList()
          ..sort((first, second) => second.at.compareTo(first.at));

    return Scaffold(
      appBar: AppBar(
        title: const Text("Obrolan"),
        actions: [
          IconButton(
            tooltip: "Mulai obrolan",
            onPressed: _openCompose,
            icon: const Icon(Icons.add_comment_outlined),
          ),
        ],
      ),
      body: Column(
        children: [
          Container(
            margin: const EdgeInsets.fromLTRB(16, 8, 16, 12),
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: Theme.of(context).colorScheme.secondaryContainer,
              borderRadius: BorderRadius.circular(12),
            ),
            child: const Row(
              children: [
                Icon(Icons.visibility_outlined, semanticLabel: "Obrolan demo"),
                SizedBox(width: 8),
                Expanded(child: Text("Contoh obrolan · hanya tersimpan selama sesi demo")),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: TextField(
              controller: _searchController,
              decoration: InputDecoration(
                labelText: "Cari percakapan",
                hintText: "Nama atau isi pesan",
                prefixIcon: const Icon(Icons.search),
                suffixIcon: _searchController.text.isEmpty
                    ? null
                    : IconButton(
                        tooltip: "Hapus pencarian",
                        onPressed: () {
                          _searchController.clear();
                          setState(() {});
                        },
                        icon: const Icon(Icons.close),
                      ),
                border: const OutlineInputBorder(),
              ),
              onChanged: (_) => setState(() {}),
            ),
          ),
          const SizedBox(height: 8),
          Expanded(
            child: conversations.isEmpty
                ? ListView(
                    padding: const EdgeInsets.all(16),
                    children: [
                      const EmptyPanel(
                        title: "Belum ada percakapan",
                        body: "Mulai obrolan dengan teman contoh. Pesan tetap di sesi demo ini.",
                        icon: Icons.forum_outlined,
                      ),
                      OutlinedButton.icon(
                        onPressed: _openCompose,
                        icon: const Icon(Icons.add_comment_outlined),
                        label: const Text("Mulai obrolan"),
                      ),
                    ],
                  )
                : shown.isEmpty
                ? ListView(
                    padding: const EdgeInsets.all(16),
                    children: [
                      const EmptyPanel(
                        title: "Percakapan tidak ditemukan",
                        body: "Coba nama atau kata lain dari pesan contoh.",
                        icon: Icons.search_off_outlined,
                      ),
                      OutlinedButton(
                        onPressed: () {
                          _searchController.clear();
                          setState(() {});
                        },
                        child: const Text("Hapus pencarian"),
                      ),
                    ],
                  )
                : ListView.separated(
                    padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
                    itemCount: shown.length,
                    separatorBuilder: (context, index) => const Divider(height: 1, indent: 72),
                    itemBuilder: (context, index) => _ConversationTile(
                      conversation: shown[index],
                      onTap: () => context.push("/app/obrolan/${shown[index].id}"),
                    ),
                  ),
          ),
        ],
      ),
    );
  }

  Future<void> _openCompose() async {
    final participantId = await showDialog<String>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text("Mulai obrolan"),
        content: ConstrainedBox(
          constraints: const BoxConstraints(maxHeight: 420),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Padding(
                  padding: EdgeInsets.only(bottom: 12),
                  child: Text(
                    "Pilih teman contoh. Tidak ada pesan yang dikirim ke orang sungguhan.",
                  ),
                ),
                for (final participant in demoChatParticipants)
                  ListTile(
                    leading: CircleAvatar(child: Text(participant.initials)),
                    title: Text(participant.name),
                    trailing: const Icon(Icons.chevron_right),
                    onTap: () => Navigator.of(dialogContext).pop(participant.id),
                  ),
              ],
            ),
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(),
            child: const Text("Batal"),
          ),
        ],
      ),
    );
    if (!mounted || participantId == null) return;
    final conversationId = ref
        .read(demoChatControllerProvider.notifier)
        .startConversation(participantId);
    if (mounted) context.push("/app/obrolan/$conversationId");
  }
}

class _ConversationTile extends StatelessWidget {
  const _ConversationTile({required this.conversation, required this.onTap});

  final ChatConversation conversation;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => ListTile(
    minVerticalPadding: 12,
    contentPadding: const EdgeInsets.symmetric(horizontal: 4, vertical: 4),
    leading: CircleAvatar(
      radius: 24,
      child: Text(conversation.initials, semanticsLabel: "Avatar contoh ${conversation.initials}"),
    ),
    title: Text(
      conversation.name,
      maxLines: 1,
      overflow: TextOverflow.ellipsis,
      style: TextStyle(fontWeight: conversation.unread > 0 ? FontWeight.w700 : FontWeight.w600),
    ),
    subtitle: Text(
      conversation.preview,
      maxLines: 2,
      overflow: TextOverflow.ellipsis,
      style: TextStyle(
        color: conversation.unread > 0
            ? Theme.of(context).colorScheme.onSurface
            : Theme.of(context).extension<CampusColors>()!.muted,
        fontWeight: conversation.unread > 0 ? FontWeight.w600 : FontWeight.normal,
      ),
    ),
    trailing: SizedBox(
      width: 88,
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          Text(
            DateFormat("d MMM", "id_ID").format(conversation.at),
            style: Theme.of(context).textTheme.labelSmall,
          ),
          const SizedBox(height: 4),
          if (conversation.unread > 0)
            Container(
              constraints: const BoxConstraints(minWidth: 32, minHeight: 28),
              alignment: Alignment.center,
              padding: const EdgeInsets.symmetric(horizontal: 8),
              decoration: BoxDecoration(
                color: Theme.of(context).colorScheme.primary,
                borderRadius: BorderRadius.circular(20),
              ),
              child: Text(
                "${conversation.unread} baru",
                style: Theme.of(context).textTheme.labelSmall?.copyWith(
                  color: Theme.of(context).colorScheme.onPrimary,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
        ],
      ),
    ),
    onTap: onTap,
  );
}
