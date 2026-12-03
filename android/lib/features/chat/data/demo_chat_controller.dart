import "package:flutter_riverpod/flutter_riverpod.dart";

import "../domain/chat_conversation.dart";

final demoChatControllerProvider = NotifierProvider<DemoChatController, List<ChatConversation>>(
  DemoChatController.new,
);

class DemoChatController extends Notifier<List<ChatConversation>> {
  int _messageSequence = 0;

  @override
  List<ChatConversation> build() => createDemoConversations();

  void markRead(String conversationId) {
    state = [
      for (final conversation in state)
        if (conversation.id == conversationId) conversation.copyWith(unread: 0) else conversation,
    ];
  }

  String startConversation(String participantId) {
    final existing = state.where((conversation) => conversation.participantId == participantId);
    if (existing.isNotEmpty) return existing.first.id;
    final participant = demoChatParticipants.firstWhere((person) => person.id == participantId);
    final id = "demo-chat-$participantId";
    state = [
      ChatConversation(
        id: id,
        participantId: participant.id,
        name: participant.name,
        initials: participant.initials,
        preview: "Belum ada pesan",
        at: DateTime(2026, 12, 4, 8),
        unread: 0,
        messages: const [],
      ),
      ...state,
    ];
    return id;
  }

  void sendMessage(String conversationId, String body) {
    final normalized = body.trim();
    if (normalized.isEmpty) return;
    final now = DateTime.now();
    state = [
      for (final conversation in state)
        if (conversation.id == conversationId)
          conversation.copyWith(
            preview: normalized,
            at: now,
            unread: 0,
            messages: [
              ...conversation.messages,
              ChatMessage(
                id: "local-${++_messageSequence}",
                body: normalized,
                at: now,
                mine: true,
              ),
            ],
          )
        else
          conversation,
    ];
  }
}
