"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { showToast } from "./Toast";

interface AddContactModalProps {
  onClose: () => void;
}

export default function AddContactModal({ onClose }: AddContactModalProps) {
  const [identifier, setIdentifier] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim()) return;
    setLoading(true);
    try {
      await api.addContact(identifier.trim());
      showToast("Contact added", "success");
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to add contact", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-sm mx-4 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-signal-gray-200">
          <h3 className="text-lg font-semibold text-signal-gray-900">Add contact</h3>
          <button onClick={onClose} className="p-1 hover:bg-signal-gray-100 rounded-full">
            <svg className="w-5 h-5 text-signal-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-signal-gray-700 mb-1">
              Phone number or username
            </label>
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="e.g. bob or +15550010002"
              className="w-full px-4 py-2.5 border border-signal-gray-300 rounded-lg text-sm focus:outline-none focus:border-signal-blue focus:ring-1 focus:ring-signal-blue"
              autoFocus
            />
          </div>
          <button
            type="submit"
            disabled={loading || !identifier.trim()}
            className="w-full py-2.5 bg-signal-blue text-white rounded-lg font-medium hover:bg-signal-blue-dark disabled:opacity-40 transition-colors"
          >
            {loading ? "Adding..." : "Add contact"}
          </button>
        </form>
      </div>
    </div>
  );
}
