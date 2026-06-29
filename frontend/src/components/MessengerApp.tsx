"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import type { Conversation } from "@/lib/types";
import Avatar from "./Avatar";
import ConversationList from "./ConversationList";
import ChatPane from "./ChatPane";
import NewChatModal from "./NewChatModal";
import NewGroupModal from "./NewGroupModal";
import AddContactModal from "./AddContactModal";

export default function MessengerApp() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showNewChat, setShowNewChat] = useState(false);
  const [showNewGroup, setShowNewGroup] = useState(false);
  const [showAddContact, setShowAddContact] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadConversations = useCallback(async () => {
    try {
      const convs = await api.getConversations();
      setConversations(convs);
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  const activeConversation = conversations.find((c) => c.id === activeId) || null;

  const handleChatCreated = (id: number) => {
    loadConversations();
    setActiveId(id);
  };

  if (!user) return null;

  return (
    <div className="h-screen flex bg-white overflow-hidden">
      {/* Sidebar */}
      <div className="w-full md:w-[360px] lg:w-[380px] flex flex-col border-r border-signal-gray-200 bg-white flex-shrink-0">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-signal-gray-200">
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="relative"
          >
            <Avatar src={user.avatar_url} name={user.display_name} size="sm" />
            {showMenu && (
              <div className="absolute top-full left-0 mt-2 w-56 bg-white rounded-lg shadow-xl border border-signal-gray-200 py-1 z-50">
                <div className="px-4 py-3 border-b border-signal-gray-100">
                  <p className="font-medium text-sm text-signal-gray-900">{user.display_name}</p>
                  <p className="text-xs text-signal-gray-500">{user.phone || user.username}</p>
                </div>
                <button
                  onClick={() => { router.push("/settings"); setShowMenu(false); }}
                  className="w-full text-left px-4 py-2.5 text-sm text-signal-gray-700 hover:bg-signal-gray-50"
                >
                  Settings
                </button>
                <button
                  onClick={() => { logout(); router.push("/login"); }}
                  className="w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50"
                >
                  Log out
                </button>
              </div>
            )}
          </button>
          <h1 className="text-lg font-semibold text-signal-gray-900">Signal</h1>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setShowNewChat(true)}
              className="p-2 rounded-full hover:bg-signal-gray-100 text-signal-gray-600"
              title="New chat"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </button>
            <button
              onClick={() => setShowNewGroup(true)}
              className="p-2 rounded-full hover:bg-signal-gray-100 text-signal-gray-600"
              title="New group"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>
            <button
              onClick={() => setShowAddContact(true)}
              className="p-2 rounded-full hover:bg-signal-gray-100 text-signal-gray-600"
              title="Add contact"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
              </svg>
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="px-4 py-2">
          <div className="relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-signal-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-signal-gray-100 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-signal-blue"
            />
          </div>
        </div>

        {/* Conversation list */}
        {loading ? (
          <div className="flex-1 flex items-center justify-center text-signal-gray-500 text-sm">
            Loading...
          </div>
        ) : (
          <ConversationList
            conversations={conversations}
            activeId={activeId}
            currentUserId={user.id}
            onSelect={setActiveId}
            searchQuery={searchQuery}
          />
        )}
      </div>

      {/* Chat pane - hidden on mobile when no chat selected */}
      <div className={`flex-1 flex flex-col min-w-0 ${!activeId ? "hidden md:flex" : "flex"}`}>
        {activeId && (
          <button
            onClick={() => setActiveId(null)}
            className="md:hidden flex items-center gap-2 px-4 py-2 border-b border-signal-gray-200 text-sm text-signal-blue"
          >
            ← Back
          </button>
        )}
        <ChatPane
          conversation={activeConversation}
          currentUserId={user.id}
          onConversationUpdate={loadConversations}
        />
      </div>

      {/* Modals */}
      {showNewChat && (
        <NewChatModal onClose={() => setShowNewChat(false)} onChatCreated={handleChatCreated} />
      )}
      {showNewGroup && (
        <NewGroupModal onClose={() => setShowNewGroup(false)} onGroupCreated={handleChatCreated} />
      )}
      {showAddContact && <AddContactModal onClose={() => setShowAddContact(false)} />}

      {/* Click outside to close menu */}
      {showMenu && (
        <div className="fixed inset-0 z-40" onClick={() => setShowMenu(false)} />
      )}
    </div>
  );
}
