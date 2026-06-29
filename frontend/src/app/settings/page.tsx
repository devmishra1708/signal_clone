"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { showToast } from "@/components/Toast";
import Avatar from "@/components/Avatar";

const PLACEHOLDER_SECTIONS = [
  { title: "Privacy", description: "Screen lock, registration lock, and more" },
  { title: "Notifications", description: "Sounds, message previews, and badges" },
  { title: "Appearance", description: "Theme, font size, and chat colors" },
  { title: "Linked Devices", description: "Connect desktop and tablet" },
  { title: "Voice & Video Calls", description: "Call settings and permissions" },
  { title: "Stories", description: "Share moments with contacts" },
  { title: "End-to-End Encryption", description: "Safety numbers and key verification" },
];

export default function SettingsPage() {
  const { user, loading, logout, refreshUser } = useAuth();
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.push("/login");
    if (user) {
      setDisplayName(user.display_name);
      setBio(user.bio || "");
    }
  }, [user, loading, router]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.updateProfile({ display_name: displayName, bio });
      await refreshUser();
      showToast("Profile updated", "success");
    } catch {
      showToast("Failed to update profile", "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading || !user) return null;

  return (
    <div className="min-h-screen bg-signal-gray-50">
      <div className="max-w-lg mx-auto">
        <div className="flex items-center gap-3 px-4 py-4 bg-white border-b border-signal-gray-200">
          <button onClick={() => router.push("/")} className="text-signal-blue text-sm font-medium">
            ← Back
          </button>
          <h1 className="text-lg font-semibold text-signal-gray-900 flex-1 text-center mr-12">Settings</h1>
        </div>

        <div className="p-4 space-y-4">
          <div className="bg-white rounded-xl border border-signal-gray-200 p-5">
            <div className="flex items-center gap-4 mb-4">
              <Avatar src={user.avatar_url} name={user.display_name} size="lg" />
              <div>
                <p className="font-semibold text-signal-gray-900">{user.display_name}</p>
                <p className="text-sm text-signal-gray-500">{user.phone || user.username}</p>
              </div>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-signal-gray-700 mb-1">Display name</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-4 py-2.5 border border-signal-gray-300 rounded-lg text-sm focus:outline-none focus:border-signal-blue"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-signal-gray-700 mb-1">About</label>
                <input
                  type="text"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full px-4 py-2.5 border border-signal-gray-300 rounded-lg text-sm focus:outline-none focus:border-signal-blue"
                />
              </div>
              <button
                onClick={handleSave}
                disabled={saving}
                className="w-full py-2.5 bg-signal-blue text-white rounded-lg font-medium hover:bg-signal-blue-dark disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save changes"}
              </button>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-signal-gray-200 overflow-hidden">
            {PLACEHOLDER_SECTIONS.map((section, i) => (
              <button
                key={section.title}
                className={`w-full flex items-center justify-between px-5 py-4 hover:bg-signal-gray-50 cursor-not-allowed ${
                  i > 0 ? "border-t border-signal-gray-100" : ""
                }`}
                onClick={() => showToast("Coming soon", "info")}
              >
                <div className="text-left">
                  <p className="text-sm font-medium text-signal-gray-900">{section.title}</p>
                  <p className="text-xs text-signal-gray-500">{section.description}</p>
                </div>
                <span className="text-xs text-signal-gray-400 bg-signal-gray-100 px-2 py-0.5 rounded">Soon</span>
              </button>
            ))}
          </div>

          <button
            onClick={() => { logout(); router.push("/login"); }}
            className="w-full py-3 bg-white border border-red-200 text-red-600 rounded-xl font-medium hover:bg-red-50"
          >
            Log out
          </button>
        </div>
      </div>
    </div>
  );
}
