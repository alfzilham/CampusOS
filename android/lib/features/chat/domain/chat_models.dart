import "../../../core/network/json.dart";

class Conversation {
  const Conversation({
    required this.id,
    required this.kind,
    required this.title,
    required this.subtitle,
    required this.unread,
    required this.lastMessageAt,
  });

  final String id;
  final String kind;
  final String title;
  final String? subtitle;
  final int unread;
  final DateTime? lastMessageAt;

  factory Conversation.fromJson(Map<String, Object?> json) => Conversation(
    id: jsonString(json, "id"),
    kind: jsonString(json, "kind"),
    title: jsonString(json, "title"),
    subtitle: jsonStringOrNull(json, "subtitle"),
    unread: jsonInt(json, "unread"),
    lastMessageAt: jsonDateTimeOrNull(json, "lastMessageAt"),
  );
}

class ChatMessage {
  const ChatMessage({
    required this.id,
    required this.seq,
    required this.conversationId,
    required this.senderId,
    required this.senderName,
    required this.body,
    required this.hidden,
    required this.createdAt,
  });

  final String id;
  final int seq;
  final String conversationId;
  final String senderId;
  final String senderName;
  final String? body;
  final bool hidden;
  final DateTime createdAt;

  factory ChatMessage.fromJson(Map<String, Object?> json) {
    final sender = jsonMap(json["sender"]);
    return ChatMessage(
      id: jsonString(json, "id"),
      seq: jsonInt(json, "seq"),
      conversationId: jsonString(json, "conversationId"),
      senderId: jsonString(sender, "id"),
      senderName: jsonString(sender, "name"),
      body: jsonStringOrNull(json, "body"),
      hidden: jsonBool(json, "hidden"),
      createdAt: jsonDateTime(json, "createdAt"),
    );
  }
}

class ChatPerson {
  const ChatPerson({required this.id, required this.name, required this.role});

  final String id;
  final String name;
  final String role;

  factory ChatPerson.fromJson(Map<String, Object?> json) => ChatPerson(
    id: jsonString(json, "id"),
    name: jsonString(json, "name"),
    role: jsonString(json, "role"),
  );
}
