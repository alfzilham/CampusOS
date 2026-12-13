import "package:flutter_riverpod/flutter_riverpod.dart";

import "../../../core/providers.dart";
import "../domain/chat_models.dart";

final conversationsProvider = FutureProvider<List<Conversation>>(
  (ref) => ref.watch(apiClientProvider).getConversations(),
);

final chatMessagesProvider = FutureProvider.family<List<ChatMessage>, String>(
  (ref, conversationId) => ref.watch(apiClientProvider).getChatMessages(conversationId, limit: 100),
);

final chatPeopleProvider = FutureProvider.family<List<ChatPerson>, String>(
  (ref, query) => ref.watch(apiClientProvider).getChatPeople(q: query.isEmpty ? null : query),
);
