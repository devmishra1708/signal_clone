"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { showToast } from "@/components/Toast";

export default function RegisterPage() {
  const { register, user, loading } = useAuth();
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("123456");
  const [submitting, setSubmitting] = useState(false);
  const [usePhone, setUsePhone] = useState(true);

  if (!loading && user) {
    router.push("/");
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await register({
        display_name: displayName,
        phone: usePhone ? phone : undefined,
        username: !usePhone ? username : undefined,
        password,
        otp,
      });
      showToast("Account created!", "success");
      router.push("/");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Registration failed", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-signal-gray-50 px-4 py-8">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-signal-gray-900">Create account</h1>
          <p className="text-sm text-signal-gray-500 mt-1">Join Signal Clone</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm border border-signal-gray-200 p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-signal-gray-700 mb-1">
              Display name
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your name"
              className="w-full px-4 py-2.5 border border-signal-gray-300 rounded-lg text-sm focus:outline-none focus:border-signal-blue focus:ring-1 focus:ring-signal-blue"
              required
            />
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setUsePhone(true)}
              className={`flex-1 py-2 text-sm rounded-lg border ${
                usePhone ? "border-signal-blue bg-signal-blue/5 text-signal-blue" : "border-signal-gray-300 text-signal-gray-600"
              }`}
            >
              Phone
            </button>
            <button
              type="button"
              onClick={() => setUsePhone(false)}
              className={`flex-1 py-2 text-sm rounded-lg border ${
                !usePhone ? "border-signal-blue bg-signal-blue/5 text-signal-blue" : "border-signal-gray-300 text-signal-gray-600"
              }`}
            >
              Username
            </button>
          </div>

          {usePhone ? (
            <div>
              <label className="block text-sm font-medium text-signal-gray-700 mb-1">
                Phone number
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+15550010099"
                className="w-full px-4 py-2.5 border border-signal-gray-300 rounded-lg text-sm focus:outline-none focus:border-signal-blue focus:ring-1 focus:ring-signal-blue"
                required
              />
            </div>
          ) : (
            <div>
              <label className="block text-sm font-medium text-signal-gray-700 mb-1">
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="yourname"
                className="w-full px-4 py-2.5 border border-signal-gray-300 rounded-lg text-sm focus:outline-none focus:border-signal-blue focus:ring-1 focus:ring-signal-blue"
                required
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-signal-gray-700 mb-1">
              Verification code
            </label>
            <input
              type="text"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="123456"
              className="w-full px-4 py-2.5 border border-signal-gray-300 rounded-lg text-sm focus:outline-none focus:border-signal-blue focus:ring-1 focus:ring-signal-blue"
              required
            />
            <p className="text-xs text-signal-gray-400 mt-1">Mock OTP: use 123456</p>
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
              minLength={4}
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 bg-signal-blue text-white rounded-lg font-medium hover:bg-signal-blue-dark disabled:opacity-50 transition-colors"
          >
            {submitting ? "Creating account..." : "Create account"}
          </button>
        </form>

        <p className="text-center text-sm text-signal-gray-500 mt-6">
          Already have an account?{" "}
          <Link href="/login" className="text-signal-blue font-medium hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
