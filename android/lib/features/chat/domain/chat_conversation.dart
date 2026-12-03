class ChatMessage {
  const ChatMessage({required this.id, required this.body, required this.at, required this.mine});

  final String id;
  final String body;
  final DateTime at;
  final bool mine;
}

class ChatConversation {
  const ChatConversation({
    required this.id,
    required this.participantId,
    required this.name,
    required this.initials,
    required this.preview,
    required this.at,
    required this.unread,
    required this.messages,
  });

  final String id;
  final String participantId;
  final String name;
  final String initials;
  final String preview;
  final DateTime at;
  final int unread;
  final List<ChatMessage> messages;

  ChatConversation copyWith({
    String? preview,
    DateTime? at,
    int? unread,
    List<ChatMessage>? messages,
  }) => ChatConversation(
    id: id,
    participantId: participantId,
    name: name,
    initials: initials,
    preview: preview ?? this.preview,
    at: at ?? this.at,
    unread: unread ?? this.unread,
    messages: messages ?? this.messages,
  );
}

class ChatParticipant {
  const ChatParticipant({required this.id, required this.name, required this.initials});

  final String id;
  final String name;
  final String initials;
}

const demoChatParticipants = [
  ChatParticipant(id: "p2", name: "Teman Demo 2", initials: "T2"),
  ChatParticipant(
    id: "p3",
    name: "Teman Demo 3 dengan Nama yang Cukup Panjang untuk Menguji Baris",
    initials: "T3",
  ),
  ChatParticipant(id: "p4", name: "Teman Demo 4", initials: "T4"),
  ChatParticipant(id: "p5", name: "Teman Demo 5", initials: "T5"),
];

List<ChatConversation> createDemoConversations() => [
  ChatConversation(
    id: "ch1",
    participantId: "p2",
    name: "Teman Demo 2",
    initials: "T2",
    preview: "Nanti praktikum bawa laptop masing-masing ya",
    at: DateTime(2026, 11, 30, 8, 47),
    unread: 2,
    messages: [
      ChatMessage(
        id: "m1",
        body: "Sudah lihat tugas laporan praktikum 5?",
        at: DateTime(2026, 11, 30, 8, 40),
        mine: false,
      ),
      ChatMessage(
        id: "m2",
        body: "Sudah, tenggatnya Rabu malam.",
        at: DateTime(2026, 11, 30, 8, 44),
        mine: true,
      ),
      ChatMessage(
        id: "m3",
        body: "Nanti praktikum bawa laptop masing-masing ya",
        at: DateTime(2026, 11, 30, 8, 47),
        mine: false,
      ),
    ],
  ),
  ChatConversation(
    id: "ch2",
    participantId: "p4",
    name: "Teman Demo 4",
    initials: "T4",
    preview: "Terima kasih catatannya!",
    at: DateTime(2026, 11, 29, 21, 10),
    unread: 0,
    messages: [
      ChatMessage(
        id: "m4",
        body: "Ini catatan Matematika Dasar minggu lalu.",
        at: DateTime(2026, 11, 29, 21, 2),
        mine: true,
      ),
      ChatMessage(
        id: "m5",
        body: "Terima kasih catatannya!",
        at: DateTime(2026, 11, 29, 21, 10),
        mine: false,
      ),
    ],
  ),
];
