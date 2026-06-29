"use client";

import Avatar from "./Avatar";
import type { Conversation } from "@/lib/types";
import {
  formatTime,
  getConversationAvatar,
  getConversationTitle,
  isOtherOnline,
} from "@/lib/utils";

interface ConversationListProps {
  conversations: Conversation[];
  activeId: number | null;
  currentUserId: number;
  onSelect: (id: number) => void;
  searchQuery: string;
}

export default function ConversationList({
  conversations,
  activeId,
  currentUserId,
  onSelect,
  searchQuery,
}: ConversationListProps) {
  const filtered = conversations.filter((c) => {
    if (!searchQuery) return true;
    const title = getConversationTitle(c, currentUserId).toLowerCase();
    const preview = c.last_message?.content.toLowerCase() || "";
    return title.includes(searchQuery.toLowerCase()) || preview.includes(searchQuery.toLowerCase());
  });

  if (filtered.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-signal-gray-500 text-sm p-4">
        {searchQuery ? "No conversations found" : "No conversations yet"}
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      {filtered.map((conv) => {
        const title = getConversationTitle(conv, currentUserId);
        const avatar = getConversationAvatar(conv, currentUserId);
        const online = isOtherOnline(conv, currentUserId);
        const isActive = conv.id === activeId;
        const hasUnread = conv.unread_count > 0;

        return (
          <button
            key={conv.id}
            onClick={() => onSelect(conv.id)}
            className={`w-full flex items-center gap-3 px-4 py-3 hover:bg-signal-gray-100 transition-colors text-left ${
              isActive ? "bg-signal-gray-100" : ""
            }`}
          >
            <Avatar
              src={avatar}
              name={title}
              online={conv.type === "direct" ? online : undefined}
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <span
                  className={`text-[15px] truncate ${
                    hasUnread ? "font-semibold text-signal-gray-900" : "font-medium text-signal-gray-800"
                  }`}
                >
                  {title}
                </span>
                {conv.last_message && (
                  <span className="text-xs text-signal-gray-500 ml-2 flex-shrink-0">
                    {formatTime(conv.last_message.created_at)}
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between mt-0.5">
                <p
                  className={`text-sm truncate ${
                    hasUnread ? "text-signal-gray-800 font-medium" : "text-signal-gray-500"
                  }`}
                >
                  {conv.last_message?.content || "No messages yet"}
                </p>
                {hasUnread && (
                  <span className="ml-2 flex-shrink-0 w-5 h-5 bg-signal-blue rounded-full text-white text-xs flex items-center justify-center">
                    {conv.unread_count > 9 ? "9+" : conv.unread_count}
                  </span>
                )}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
