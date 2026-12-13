import "dart:async";

import "package:material_ui/material_ui.dart";
import "package:flutter_riverpod/flutter_riverpod.dart";
import "package:intl/intl.dart";

import "../../../core/errors/error_messages.dart";
import "../../../core/theme/campus_theme.dart";
import "../../../core/widgets/async_panel.dart";
import "../../academic/data/academic_records_repository.dart";
import "../../academic/presentation/academic_async.dart";
import "../../auth/presentation/auth_controller.dart";
import "../data/chat_repository.dart";
import "../domain/chat_models.dart";

class ChatThreadScreen extends ConsumerStatefulWidget {
  const ChatThreadScreen({super.key, required this.conversationId});

  final String conversationId;

  @override
  ConsumerState<ChatThreadScreen> createState() => _ChatThreadScreenState();
}

class _ChatThreadScreenState extends ConsumerState<ChatThreadScreen> {
  final _composer = TextEditingController();
  Timer? _poll;
  bool _sending = false;
  bool _markedRead = false;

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
    _composer.dispose();
    super.dispose();
  }

  Future<void> _send() async {
    final body = _composer.text.trim();
    if (body.isEmpty || _sending) return;
    setState(() => _sending = true);
    try {
      await ref.read(chatActionsProvider).send(widget.conversationId, body);
      _composer.clear();
      ref.invalidate(chatMessagesProvider(widget.conversationId));
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text("Pesan belum terkirim: ${friendlyErrorMessage(error)}")),
        );
      }
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final value = ref.watch(chatMessagesProvider(widget.conversationId));
    final canWrite = canWriteAcademic(ref.watch(authControllerProvider));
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
              builder: (items) {
                if (canWrite && !_markedRead && items.isNotEmpty) {
                  _markedRead = true;
                  WidgetsBinding.instance.addPostFrameCallback((_) {
                    if (!mounted) return;
                    ref
                        .read(chatActionsProvider)
                        .markRead(widget.conversationId, upToSeq: items.last.seq)
                        .catchError((_) {});
                  });
                }
                return ListView(
                  padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
                  children: [
                    for (final message in items)
                      _MessageBubble(
                        message: message,
                        mine: myId != null && message.senderId == myId,
                      ),
                  ],
                );
              },
            ),
          ),
          SafeArea(
            top: false,
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: _composer,
                          enabled: canWrite && !_sending,
                          minLines: 1,
                          maxLines: 4,
                          textInputAction: TextInputAction.newline,
                          decoration: const InputDecoration(
                            labelText: "Tulis pesan",
                            prefixIcon: Icon(Icons.edit_outlined),
                            border: OutlineInputBorder(),
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      IconButton.filled(
                        tooltip: "Kirim pesan",
                        onPressed: canWrite && !_sending ? _send : null,
                        icon: _sending
                            ? const SizedBox.square(
                                dimension: 18,
                                child: CircularProgressIndicator(strokeWidth: 2),
                              )
                            : const Icon(Icons.send_rounded),
                      ),
                    ],
                  ),
                  if (!canWrite) ...[
                    const SizedBox(height: 6),
                    Text(
                      "Masuk lagi untuk memperbarui izin tindakan akademik (academic:write) sebelum mengirim pesan.",
                      style: TextStyle(color: muted, fontSize: 12),
                    ),
                  ],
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
