export function formatTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));

  if (days === 0) {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  if (days === 1) return "Yesterday";
  if (days < 7) {
    return date.toLocaleDateString([], { weekday: "short" });
  }
  return date.toLocaleDateString([], { month: "short", day: "numeric" });
}

export function formatMessageTime(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function getConversationTitle(
  conversation: import("./types").Conversation,
  currentUserId: number
): string {
  if (conversation.type === "group") {
    return conversation.name || "Group";
  }
  const other = conversation.participants.find((p) => p.user.id !== currentUserId);
  return other?.user.display_name || "Unknown";
}

export function getConversationAvatar(
  conversation: import("./types").Conversation,
  currentUserId: number
): string | undefined {
  if (conversation.type === "group") {
    return conversation.avatar_url;
  }
  const other = conversation.participants.find((p) => p.user.id !== currentUserId);
  return other?.user.avatar_url;
}

export function isOtherOnline(
  conversation: import("./types").Conversation,
  currentUserId: number
): boolean {
  if (conversation.type === "group") return false;
  const other = conversation.participants.find((p) => p.user.id !== currentUserId);
  return other?.user.is_online ?? false;
}
