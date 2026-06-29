"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { showToast } from "./Toast";
import Avatar from "./Avatar";
import type { User } from "@/lib/types";

interface NewGroupModalProps {
  onClose: () => void;
  onGroupCreated: (conversationId: number) => void;
}

export default function NewGroupModal({ onClose, onGroupCreated }: NewGroupModalProps) {
  const [name, setName] = useState("");
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<User[]>([]);
  const [selected, setSelected] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);

  const handleSearch = async (q: string) => {
    setQuery(q);
    if (q.length < 1) {
      setUsers([]);
      return;
    }
    try {
      const results = await api.searchUsers(q);
      setUsers(results.filter((u) => !selected.some((s) => s.id === u.id)));
    } catch {
      showToast("Search failed", "error");
    }
  };

  const toggleUser = (user: User) => {
    setSelected((prev) =>
      prev.some((u) => u.id === user.id)
        ? prev.filter((u) => u.id !== user.id)
        : [...prev, user]
    );
    setUsers((prev) => prev.filter((u) => u.id !== user.id));
    setQuery("");
  };

  const createGroup = async () => {
    if (!name.trim() || selected.length === 0) {
      showToast("Enter a group name and select members", "error");
      return;
    }
    setLoading(true);
    try {
      const conv = await api.createGroup(name.trim(), selected.map((u) => u.id));
      showToast("Group created", "success");
      onGroupCreated(conv.id);
      onClose();
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Failed to create group", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-signal-gray-200">
          <h3 className="text-lg font-semibold text-signal-gray-900">New group</h3>
          <button onClick={onClose} className="p-1 hover:bg-signal-gray-100 rounded-full">
            <svg className="w-5 h-5 text-signal-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="p-4 space-y-3">
          <input
            type="text"
            placeholder="Group name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-4 py-2.5 border border-signal-gray-300 rounded-lg text-sm focus:outline-none focus:border-signal-blue focus:ring-1 focus:ring-signal-blue"
          />
          {selected.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {selected.map((u) => (
                <span
                  key={u.id}
                  className="inline-flex items-center gap-1 bg-signal-blue/10 text-signal-blue text-xs px-2 py-1 rounded-full"
                >
                  {u.display_name}
                  <button onClick={() => toggleUser(u)} className="hover:text-signal-blue-dark">×</button>
                </span>
              ))}
            </div>
          )}
          <input
            type="text"
            placeholder="Add members..."
            value={query}
            onChange={(e) => handleSearch(e.target.value)}
            className="w-full px-4 py-2.5 border border-signal-gray-300 rounded-lg text-sm focus:outline-none focus:border-signal-blue focus:ring-1 focus:ring-signal-blue"
          />
        </div>
        <div className="max-h-40 overflow-y-auto">
          {users.map((user) => (
            <button
              key={user.id}
              onClick={() => toggleUser(user)}
              className="w-full flex items-center gap-3 px-5 py-2.5 hover:bg-signal-gray-50 text-left"
            >
              <Avatar src={user.avatar_url} name={user.display_name} size="sm" />
              <span className="text-sm text-signal-gray-900">{user.display_name}</span>
            </button>
          ))}
        </div>
        <div className="p-4 border-t border-signal-gray-200">
          <button
            onClick={createGroup}
            disabled={loading || !name.trim() || selected.length === 0}
            className="w-full py-2.5 bg-signal-blue text-white rounded-lg font-medium hover:bg-signal-blue-dark disabled:opacity-40 transition-colors"
          >
            {loading ? "Creating..." : "Create group"}
          </button>
        </div>
      </div>
    </div>
  );
}
