"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { api } from "@/lib/api";
import { wsClient } from "@/lib/websocket";
import type { User } from "@/lib/types";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  register: (data: {
    phone?: string;
    username?: string;
    password: string;
    display_name: string;
    otp?: string;
  }) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      wsClient.connect(token);
      api
        .me()
        .then(setUser)
        .catch(() => {
          localStorage.removeItem("token");
          wsClient.disconnect();
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (identifier: string, password: string) => {
    const res = await api.login(identifier, password);
    localStorage.setItem("token", res.access_token);
    wsClient.connect(res.access_token);
    setUser(res.user);
  };

  const register = async (data: {
    phone?: string;
    username?: string;
    password: string;
    display_name: string;
    otp?: string;
  }) => {
    const res = await api.register({ ...data, otp: data.otp || "123456" });
    localStorage.setItem("token", res.access_token);
    wsClient.connect(res.access_token);
    setUser(res.user);
  };

  const logout = () => {
    localStorage.removeItem("token");
    wsClient.disconnect();
    setUser(null);
  };

  const refreshUser = async () => {
    const u = await api.me();
    setUser(u);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
