export interface ChatPerson { id: string; name: string; role: "student" | "assistant" | "lecturer" }
export interface ChatMedia { id: string; name: string; contentType: string; size: number }
export interface ChatMessage {
  id: string; seq: number; conversationId: string; sender: { id: string; name: string };
  body: string | null; hidden: boolean; attachment: ChatMedia | null; createdAt: string;
}
export interface ChatConversation {
  id: string; kind: "direct" | "class"; title: string; subtitle: string | null; offeringId: string | null; peer: ChatPerson | null;
  last: { body: string; senderName: string; createdAt: string } | null; unread: number; lastMessageAt: string | null;
}

export const ROLE_LABEL = { student: "Mahasiswa", assistant: "Asisten", lecturer: "Dosen" } as const;
export const initialsOf = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] ?? "").join("").toUpperCase() || "?";
export const REPORT_REASONS = [
  { value: "spam", label: "Spam" }, { value: "abuse", label: "Pelecehan atau kata kasar" }, { value: "inappropriate", label: "Tidak pantas" },
  { value: "misinformation", label: "Informasi menyesatkan" }, { value: "other", label: "Lainnya" },
] as const;
