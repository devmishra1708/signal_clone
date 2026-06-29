"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { showToast } from "@/components/Toast";

export default function LoginPage() {
  const { login, user, loading } = useAuth();
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user) {
    router.push("/");
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await login(identifier, password);
      showToast("Welcome back!", "success");
      router.push("/");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Login failed", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-signal-gray-50 px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-signal-blue mb-4">
            <svg className="w-8 h-8 text-white" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15v-2h2v2h-2zm0-4V7h2v6h-2z" opacity="0" />
              <path d="M19.05 4.05A10 10 0 004.05 19.05 10 10 0 0019.05 4.05M12 0a12 12 0 100 24 12 12 0 000-24zm-1 17v-2h2v2h-2zm0-4V7h2v6h-2z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-signal-gray-900">Signal</h1>
          <p className="text-sm text-signal-gray-500 mt-1">Sign in to continue</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm border border-signal-gray-200 p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-signal-gray-700 mb-1">
              Phone or username
            </label>
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="alice or +15550010001"
              className="w-full px-4 py-2.5 border border-signal-gray-300 rounded-lg text-sm focus:outline-none focus:border-signal-blue focus:ring-1 focus:ring-signal-blue"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-signal-gray-700 mb-1">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-2.5 border border-signal-gray-300 rounded-lg text-sm focus:outline-none focus:border-signal-blue focus:ring-1 focus:ring-signal-blue"
              required
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 bg-signal-blue text-white rounded-lg font-medium hover:bg-signal-blue-dark disabled:opacity-50 transition-colors"
          >
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <div className="mt-6 p-4 bg-white rounded-xl border border-signal-gray-200">
          <p className="text-xs font-semibold text-signal-gray-500 uppercase mb-2">Demo accounts</p>
          <div className="space-y-1 text-sm text-signal-gray-600">
            <p><span className="font-medium">alice</span> / password123</p>
            <p><span className="font-medium">bob</span> / password123</p>
            <p><span className="font-medium">carol</span> / password123</p>
          </div>
        </div>

        <p className="text-center text-sm text-signal-gray-500 mt-6">
          Don&apos;t have an account?{" "}
          <Link href="/register" className="text-signal-blue font-medium hover:underline">
            Register
          </Link>
        </p>
      </div>
    </div>
  );
}
