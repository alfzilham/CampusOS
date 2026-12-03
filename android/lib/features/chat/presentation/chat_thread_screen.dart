import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:intl/intl.dart";

import "../../../core/widgets/async_panel.dart";
import "../../auth/presentation/auth_controller.dart";
import "../data/demo_chat_controller.dart";
import "../domain/chat_conversation.dart";

class ChatThreadScreen extends ConsumerStatefulWidget {
  const ChatThreadScreen({super.key, required this.conversationId});

  final String conversationId;

  @override
  ConsumerState<ChatThreadScreen> createState() => _ChatThreadScreenState();
}

class _ChatThreadScreenState extends ConsumerState<ChatThreadScreen> {
  final _messageController = TextEditingController();
  final _scrollController = ScrollController();

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted && ref.read(authControllerProvider).isDemo) {
        ref.read(demoChatControllerProvider.notifier).markRead(widget.conversationId);
      }
    });
  }

  @override
  void dispose() {
    _messageController.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final isDemo = ref.watch(authControllerProvider).isDemo;
    if (!isDemo) {
      return Scaffold(
        appBar: AppBar(title: const Text("Percakapan")),
        body: const EmptyPanel(
          title: "Pesan belum tersedia",
          body: "API percakapan belum tersedia. Data contoh hanya dapat dibuka dalam mode demo.",
          icon: Icons.forum_outlined,
        ),
      );
    }

    final conversations = ref.watch(demoChatControllerProvider);
    final matches = conversations.where((conversation) => conversation.id == widget.conversationId);
    if (matches.isEmpty) {
      return Scaffold(
        appBar: AppBar(title: const Text("Percakapan")),
        body: const EmptyPanel(
          title: "Percakapan tidak ditemukan",
          body: "Percakapan ini tidak ada di sesi demo yang sedang berjalan.",
          icon: Icons.forum_outlined,
        ),
      );
    }
    final conversation = matches.first;

    return Scaffold(
      appBar: AppBar(
        title: Text(conversation.name, maxLines: 1, overflow: TextOverflow.ellipsis),
        bottom: const PreferredSize(
          preferredSize: Size.fromHeight(32),
          child: Padding(
            padding: EdgeInsets.only(left: 16, right: 16, bottom: 8),
            child: Align(
              alignment: Alignment.centerLeft,
              child: Text(
                "Percakapan demo · hanya tersimpan di sesi ini",
                style: TextStyle(fontSize: 12),
              ),
            ),
          ),
        ),
      ),
      body: Column(
        children: [
          Expanded(
            child: conversation.messages.isEmpty
                ? const Center(
                    child: Padding(
                      padding: EdgeInsets.all(24),
                      child: Text(
                        "Belum ada pesan. Tulis pesan pertama di bawah.",
                        textAlign: TextAlign.center,
                      ),
                    ),
                  )
                : ListView.builder(
                    controller: _scrollController,
                    padding: const EdgeInsets.fromLTRB(16, 16, 16, 20),
                    itemCount: conversation.messages.length,
                    itemBuilder: (context, index) =>
                        _MessageBubble(message: conversation.messages[index]),
                  ),
          ),
          SafeArea(
            top: false,
            child: Container(
              padding: const EdgeInsets.fromLTRB(12, 8, 12, 8),
              decoration: BoxDecoration(
                color: Theme.of(context).colorScheme.surface,
                border: Border(top: BorderSide(color: Theme.of(context).dividerColor)),
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      Expanded(
                        child: TextField(
                          controller: _messageController,
                          minLines: 1,
                          maxLines: 4,
                          textCapitalization: TextCapitalization.sentences,
                          decoration: const InputDecoration(
                            labelText: "Tulis pesan",
                            hintText: "Pesan untuk teman contoh",
                            border: OutlineInputBorder(),
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      SizedBox(
                        width: 48,
                        height: 48,
                        child: IconButton.filled(
                          tooltip: "Kirim pesan demo",
                          onPressed: _send,
                          icon: const Icon(Icons.send_rounded),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Align(
                    alignment: Alignment.centerLeft,
                    child: Text(
                      "Pesan disimpan di memori sesi demo; tidak dikirim ke orang sungguhan.",
                      style: Theme.of(context).textTheme.labelSmall,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  void _send() {
    final message = _messageController.text.trim();
    if (message.isEmpty) return;
    ref.read(demoChatControllerProvider.notifier).sendMessage(widget.conversationId, message);
    _messageController.clear();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scrollController.hasClients) {
        _scrollController.animateTo(
          _scrollController.position.maxScrollExtent,
          duration: const Duration(milliseconds: 180),
          curve: Curves.easeOut,
        );
      }
    });
  }
}

class _MessageBubble extends StatelessWidget {
  const _MessageBubble({required this.message});

  final ChatMessage message;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final mine = message.mine;
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Column(
        crossAxisAlignment: mine ? CrossAxisAlignment.end : CrossAxisAlignment.start,
        children: [
          Align(
            alignment: mine ? Alignment.centerRight : Alignment.centerLeft,
            child: ConstrainedBox(
              constraints: BoxConstraints(maxWidth: MediaQuery.sizeOf(context).width * 0.82),
              child: DecoratedBox(
                decoration: BoxDecoration(
                  color: mine ? colors.primary : colors.surface,
                  border: mine ? null : Border.all(color: Theme.of(context).dividerColor),
                  borderRadius: BorderRadius.circular(16),
                ),
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                  child: Text(
                    message.body,
                    style: TextStyle(color: mine ? colors.onPrimary : colors.onSurface),
                  ),
                ),
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.only(top: 3, left: 4, right: 4),
            child: Text(
              "${mine ? "Anda · " : "Teman · "}${DateFormat("d MMM, HH:mm", "id_ID").format(message.at)}${mine ? " · Terkirim (demo)" : ""}",
              style: Theme.of(context).textTheme.labelSmall,
            ),
          ),
        ],
      ),
    );
  }
}
