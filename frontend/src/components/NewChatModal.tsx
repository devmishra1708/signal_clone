"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { showToast } from "./Toast";
import Avatar from "./Avatar";
import type { User } from "@/lib/types";

interface NewChatModalProps {
  onClose: () => void;
  onChatCreated: (conversationId: number) => void;
}

export default function NewChatModal({ onClose, onChatCreated }: NewChatModalProps) {
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);

  const handleSearch = async (q: string) => {
    setQuery(q);
    if (q.length < 1) {
      setUsers([]);
      return;
    }
    setSearching(true);
    try {
      const results = await api.searchUsers(q);
      setUsers(results);
    } catch {
      showToast("Search failed", "error");
    } finally {
      setSearching(false);
    }
  };

  const startChat = async (userId: number) => {
    setLoading(true);
    try {
      const conv = await api.createDirect(userId);
      showToast("Conversation started", "success");
      onChatCreated(conv.id);
      onClose();
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Failed to start chat", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-signal-gray-200">
          <h3 className="text-lg font-semibold text-signal-gray-900">New conversation</h3>
          <button onClick={onClose} className="p-1 hover:bg-signal-gray-100 rounded-full">
            <svg className="w-5 h-5 text-signal-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="p-4">
          <input
            type="text"
            placeholder="Search by name, username, or phone"
            value={query}
            onChange={(e) => handleSearch(e.target.value)}
            className="w-full px-4 py-2.5 border border-signal-gray-300 rounded-lg text-sm focus:outline-none focus:border-signal-blue focus:ring-1 focus:ring-signal-blue"
            autoFocus
          />
        </div>
        <div className="max-h-64 overflow-y-auto">
          {searching && (
            <p className="text-center text-sm text-signal-gray-500 py-4">Searching...</p>
          )}
          {!searching && query && users.length === 0 && (
            <p className="text-center text-sm text-signal-gray-500 py-4">No users found</p>
          )}
          {users.map((user) => (
            <button
              key={user.id}
              onClick={() => startChat(user.id)}
              disabled={loading}
              className="w-full flex items-center gap-3 px-5 py-3 hover:bg-signal-gray-50 transition-colors text-left"
            >
              <Avatar src={user.avatar_url} name={user.display_name} size="sm" />
              <div>
                <p className="text-sm font-medium text-signal-gray-900">{user.display_name}</p>
                <p className="text-xs text-signal-gray-500">
                  {user.username ? `@${user.username}` : user.phone}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
