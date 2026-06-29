"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { api } from "@/lib/api";
import { wsClient } from "@/lib/websocket";
import type { Conversation, Message, User } from "@/lib/types";
import MessageBubble from "./MessageBubble";
import Avatar from "./Avatar";
import { showToast } from "./Toast";
import {
  getConversationAvatar,
  getConversationTitle,
  isOtherOnline,
} from "@/lib/utils";

interface ChatPaneProps {
  conversation: Conversation | null;
  currentUserId: number;
  onConversationUpdate: () => void;
}

export default function ChatPane({
  conversation,
  currentUserId,
  onConversationUpdate,
}: ChatPaneProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [typingUsers, setTypingUsers] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const [memberSearch, setMemberSearch] = useState("");
  const [memberResults, setMemberResults] = useState<User[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (!conversation) {
      setMessages([]);
      return;
    }

    setLoading(true);
    api
      .getMessages(conversation.id)
      .then((msgs) => {
        setMessages(msgs);
        api.markRead(conversation.id);
        wsClient.sendRead(conversation.id);
        onConversationUpdate();
      })
      .finally(() => setLoading(false));
  }, [conversation?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    scrollToBottom();
  }, [messages, typingUsers]);

  useEffect(() => {
    if (!conversation) return;

    const unsubNew = wsClient.on("new_message", (payload) => {
      const msg = payload as unknown as Message;
      if (msg.conversation_id === conversation.id) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === msg.id)) return prev;
          return [...prev, msg];
        });
        wsClient.sendRead(conversation.id);
        api.markRead(conversation.id);
        onConversationUpdate();
      }
    });

    const unsubSent = wsClient.on("message_sent", (payload) => {
      const msg = payload as unknown as Message;
      if (msg.conversation_id === conversation.id) {
        setMessages((prev) => {
          const filtered = prev.filter((m) => !String(m.id).startsWith("temp-"));
          if (filtered.some((m) => m.id === msg.id)) return filtered;
          return [...filtered, msg];
        });
        onConversationUpdate();
      }
    });

    const unsubStatus = wsClient.on("message_status", (payload) => {
      const { message_id, status } = payload as { message_id: number; status: string };
      setMessages((prev) =>
        prev.map((m) => (m.id === message_id ? { ...m, status: status as Message["status"] } : m))
      );
    });

    const unsubTyping = wsClient.on("typing", (payload) => {
      const { conversation_id, user_id, is_typing } = payload as {
        conversation_id: number;
        user_id: number;
        is_typing: boolean;
      };
      if (conversation_id !== conversation.id || user_id === currentUserId) return;
      setTypingUsers((prev) =>
        is_typing
          ? prev.includes(user_id)
            ? prev
            : [...prev, user_id]
          : prev.filter((id) => id !== user_id)
      );
    });

    const unsubRead = wsClient.on("messages_read", (payload) => {
      const { conversation_id, user_id } = payload as {
        conversation_id: number;
        user_id: number;
      };
      if (conversation_id !== conversation.id || user_id === currentUserId) return;
      setMessages((prev) =>
        prev.map((m) =>
          m.sender_id === currentUserId ? { ...m, status: "read" as const } : m
        )
      );
    });

    const unsubPresence = wsClient.on("presence", () => {
      onConversationUpdate();
    });

    return () => {
      unsubNew();
      unsubSent();
      unsubStatus();
      unsubTyping();
      unsubRead();
      unsubPresence();
    };
  }, [conversation, currentUserId, onConversationUpdate]);

  const handleTyping = useCallback(() => {
    if (!conversation) return;
    wsClient.sendTyping(conversation.id, true);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      wsClient.sendTyping(conversation!.id, false);
    }, 2000);
  }, [conversation]);

  const handleSend = () => {
    if (!conversation || !input.trim()) return;
    const content = input.trim();
    setInput("");

    const tempMsg: Message = {
      id: Date.now(),
      conversation_id: conversation.id,
      sender_id: currentUserId,
      sender: { id: currentUserId, display_name: "You" },
      content,
      status: "sending",
      created_at: new Date().toISOString(),
      read_by: [],
    };
    setMessages((prev) => [...prev, tempMsg]);
    wsClient.sendMessage(conversation.id, content);
    wsClient.sendTyping(conversation.id, false);
  };

  if (!conversation) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-signal-gray-50 text-signal-gray-500">
        <div className="w-20 h-20 mb-4 rounded-full bg-signal-gray-200 flex items-center justify-center">
          <svg className="w-10 h-10 text-signal-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
          </svg>
        </div>
        <p className="text-lg font-medium text-signal-gray-700">Select a conversation</p>
        <p className="text-sm mt-1">Choose from your existing conversations or start a new one</p>
      </div>
    );
  }

  const title = getConversationTitle(conversation, currentUserId);
  const avatar = getConversationAvatar(conversation, currentUserId);
  const online = isOtherOnline(conversation, currentUserId);
  const isGroup = conversation.type === "group";

  const typingNames = typingUsers
    .map((uid) => conversation.participants.find((p) => p.user.id === uid)?.user.display_name)
    .filter(Boolean);

  const isGroupAdmin =
    isGroup &&
    conversation.participants.some(
      (p) => p.user.id === currentUserId && p.role === "admin"
    );

  const searchMembers = async (q: string) => {
    setMemberSearch(q);
    if (q.length < 1) {
      setMemberResults([]);
      return;
    }
    try {
      const results = await api.searchUsers(q);
      const memberIds = new Set(conversation.participants.map((p) => p.user.id));
      setMemberResults(results.filter((u) => !memberIds.has(u.id)));
    } catch {
      showToast("Search failed", "error");
    }
  };

  const addMember = async (userId: number) => {
    try {
      await api.addGroupMember(conversation.id, userId);
      showToast("Member added", "success");
      setMemberSearch("");
      setMemberResults([]);
      onConversationUpdate();
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Failed to add member", "error");
    }
  };

  const removeMember = async (userId: number) => {
    try {
      await api.removeGroupMember(conversation.id, userId);
      showToast("Member removed", "success");
      onConversationUpdate();
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Failed to remove member", "error");
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-white min-w-0">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-signal-gray-200 bg-white">
        <Avatar src={avatar} name={title} size="sm" online={isGroup ? undefined : online} />
        <div className="flex-1 min-w-0">
          <h2 className="font-semibold text-signal-gray-900 truncate">{title}</h2>
          <p className="text-xs text-signal-gray-500">
            {typingNames.length > 0
              ? `${typingNames.join(", ")} typing...`
              : isGroup
              ? `${conversation.participants.length} members`
              : online
              ? "Online"
              : "Offline"}
          </p>
        </div>
        {isGroup && (
          <button
            onClick={() => setShowMembers(!showMembers)}
            className="p-2 rounded-full hover:bg-signal-gray-100 text-signal-gray-600"
            title="View members"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </button>
        )}
        <button className="p-2 rounded-full hover:bg-signal-gray-100 text-signal-gray-400 cursor-not-allowed" title="Coming Soon">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
          </svg>
        </button>
      </div>

      {/* Members panel */}
      {showMembers && isGroup && (
        <div className="border-b border-signal-gray-200 bg-signal-gray-50 px-4 py-3 max-h-56 overflow-y-auto">
          <p className="text-xs font-semibold text-signal-gray-500 uppercase mb-2">Members</p>
          {conversation.participants.map((p) => (
            <div key={p.id} className="flex items-center gap-2 py-1.5">
              <Avatar src={p.user.avatar_url} name={p.user.display_name} size="sm" />
              <span className="text-sm text-signal-gray-800 flex-1">{p.user.display_name}</span>
              {p.role === "admin" && (
                <span className="text-xs text-signal-blue bg-signal-blue/10 px-1.5 py-0.5 rounded">Admin</span>
              )}
              {(isGroupAdmin || p.user.id === currentUserId) && p.user.id !== currentUserId && (
                <button
                  onClick={() => removeMember(p.user.id)}
                  className="text-xs text-red-500 hover:text-red-700"
                >
                  Remove
                </button>
              )}
              {p.user.id === currentUserId && (
                <button
                  onClick={() => removeMember(currentUserId)}
                  className="text-xs text-red-500 hover:text-red-700"
                >
                  Leave
                </button>
              )}
            </div>
          ))}
          {isGroupAdmin && (
            <div className="mt-3 pt-3 border-t border-signal-gray-200">
              <input
                type="text"
                placeholder="Add member..."
                value={memberSearch}
                onChange={(e) => searchMembers(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-signal-gray-300 rounded-lg focus:outline-none focus:border-signal-blue"
              />
              {memberResults.map((u) => (
                <button
                  key={u.id}
                  onClick={() => addMember(u.id)}
                  className="w-full flex items-center gap-2 py-2 hover:bg-signal-gray-100 text-left"
                >
                  <Avatar src={u.avatar_url} name={u.display_name} size="sm" />
                  <span className="text-sm">{u.display_name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 bg-signal-gray-50">
        {loading ? (
          <div className="flex items-center justify-center h-full text-signal-gray-500 text-sm">
            Loading messages...
          </div>
        ) : (
          <>
            {messages.map((msg, i) => {
              const showSender =
                isGroup &&
                (i === 0 || messages[i - 1].sender_id !== msg.sender_id);
              return (
                <MessageBubble
                  key={msg.id}
                  message={msg}
                  isOwn={msg.sender_id === currentUserId}
                  showSender={showSender}
                />
              );
            })}
            {typingNames.length > 0 && (
              <div className="flex items-center gap-2 text-sm text-signal-gray-500 ml-2">
                <span className="flex gap-1">
                  <span className="w-1.5 h-1.5 bg-signal-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                  <span className="w-1.5 h-1.5 bg-signal-gray-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                  <span className="w-1.5 h-1.5 bg-signal-gray-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                </span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Input */}
      <div className="px-4 py-3 border-t border-signal-gray-200 bg-white">
        <div className="flex items-end gap-2">
          <button className="p-2 text-signal-gray-400 hover:text-signal-gray-600 cursor-not-allowed" title="Attachments - Coming Soon">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
            </svg>
          </button>
          <textarea
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              handleTyping();
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Message"
            rows={1}
            className="flex-1 resize-none rounded-3xl border border-signal-gray-300 px-4 py-2.5 text-[15px] focus:outline-none focus:border-signal-blue focus:ring-1 focus:ring-signal-blue max-h-32"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim()}
            className="p-2.5 rounded-full bg-signal-blue text-white hover:bg-signal-blue-dark disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
