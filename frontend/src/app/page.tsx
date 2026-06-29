"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import MessengerApp from "@/components/MessengerApp";

export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-white">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-3 border-signal-blue border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-signal-gray-500">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  return <MessengerApp />;
}
