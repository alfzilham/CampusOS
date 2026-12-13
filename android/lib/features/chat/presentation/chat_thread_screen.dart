import "dart:async";

import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:intl/intl.dart";

import "../../../core/theme/campus_theme.dart";
import "../../../core/widgets/async_panel.dart";
import "../../academic/data/academic_records_repository.dart";
import "../../academic/presentation/academic_async.dart";
import "../data/chat_repository.dart";
import "../domain/chat_models.dart";

class ChatThreadScreen extends ConsumerStatefulWidget {
  const ChatThreadScreen({super.key, required this.conversationId});

  final String conversationId;

  @override
  ConsumerState<ChatThreadScreen> createState() => _ChatThreadScreenState();
}

class _ChatThreadScreenState extends ConsumerState<ChatThreadScreen> {
  Timer? _poll;

  @override
  void initState() {
    super.initState();
    _poll = Timer.periodic(
      const Duration(seconds: 15),
      (_) => ref.invalidate(chatMessagesProvider(widget.conversationId)),
    );
  }

  @override
  void dispose() {
    _poll?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final value = ref.watch(chatMessagesProvider(widget.conversationId));
    final myId = ref.watch(currentProfileProvider).value?.id;
    final muted = Theme.of(context).extension<CampusColors>()!.muted;
    return Scaffold(
      appBar: AppBar(
        title: const Text("Percakapan"),
        actions: [
          IconButton(
            tooltip: "Muat ulang pesan",
            onPressed: () => ref.invalidate(chatMessagesProvider(widget.conversationId)),
            icon: const Icon(Icons.refresh),
          ),
        ],
      ),
      body: Column(
        children: [
          Expanded(
            child: academicAsync(
              value: value,
              onRetry: () => ref.invalidate(chatMessagesProvider(widget.conversationId)),
              errorTitle: "Pesan belum dapat dimuat",
              isEmpty: (items) => items.isEmpty,
              empty: const EmptyPanel(
                title: "Belum ada pesan",
                body: "Pesan pada percakapan ini akan muncul di sini.",
                icon: Icons.chat_bubble_outline,
              ),
              builder: (items) => ListView(
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
                children: [
                  for (final message in items)
                    _MessageBubble(
                      message: message,
                      mine: myId != null && message.senderId == myId,
                    ),
                ],
              ),
            ),
          ),
          SafeArea(
            top: false,
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  TextField(
                    enabled: false,
                    decoration: InputDecoration(
                      labelText: "Kirim pesan",
                      hintText: "Menunggu izin academic:write",
                      prefixIcon: const Icon(Icons.edit_outlined),
                      border: const OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    "Mengirim pesan dan menandai sudah dibaca memerlukan izin academic:write. Pengelola harus memperbarui klien OAuth sebelum tindakan ini aktif.",
                    style: TextStyle(color: muted, fontSize: 12),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _MessageBubble extends StatelessWidget {
  const _MessageBubble({required this.message, required this.mine});

  final ChatMessage message;
  final bool mine;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).extension<CampusColors>()!;
    final background = mine
        ? Theme.of(context).colorScheme.primaryContainer
        : Theme.of(context).colorScheme.surfaceContainerHighest;
    final body = message.hidden
        ? "Pesan disembunyikan oleh moderator."
        : message.body ?? "Pesan tanpa teks.";
    return Align(
      alignment: mine ? Alignment.centerRight : Alignment.centerLeft,
      child: Container(
        constraints: const BoxConstraints(maxWidth: 340),
        margin: const EdgeInsets.only(bottom: 8),
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(color: background, borderRadius: BorderRadius.circular(14)),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              mine ? "Anda" : message.senderName,
              style: TextStyle(fontWeight: FontWeight.w700, color: colors.muted),
            ),
            const SizedBox(height: 2),
            Text(body),
            const SizedBox(height: 4),
            Text(
              DateFormat("d MMM, HH:mm", "id_ID").format(message.createdAt.toLocal()),
              style: TextStyle(fontSize: 11, color: colors.muted),
            ),
          ],
        ),
      ),
    );
  }
}
