const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("token");
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Request failed" }));
    throw new Error(err.detail || "Request failed");
  }
  return res.json();
}

export const api = {
  register: (data: {
    phone?: string;
    username?: string;
    password: string;
    display_name: string;
    otp?: string;
  }) => request<import("./types").AuthResponse>("/api/auth/register", { method: "POST", body: JSON.stringify(data) }),

  login: (identifier: string, password: string) =>
    request<import("./types").AuthResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ identifier, password }),
    }),

  me: () => request<import("./types").User>("/api/auth/me"),

  updateProfile: (data: { display_name?: string; avatar_url?: string; bio?: string }) =>
    request<import("./types").User>("/api/users/me", { method: "PATCH", body: JSON.stringify(data) }),

  searchUsers: (q: string) =>
    request<import("./types").User[]>(`/api/users/search?q=${encodeURIComponent(q)}`),

  getContacts: () => request<import("./types").Contact[]>("/api/contacts"),

  addContact: (identifier: string, nickname?: string) =>
    request<import("./types").Contact>("/api/contacts", {
      method: "POST",
      body: JSON.stringify({ identifier, nickname }),
    }),

  getConversations: () => request<import("./types").Conversation[]>("/api/conversations"),

  getConversation: (id: number) =>
    request<import("./types").Conversation>(`/api/conversations/${id}`),

  createDirect: (userId: number) =>
    request<import("./types").Conversation>("/api/conversations/direct", {
      method: "POST",
      body: JSON.stringify({ user_id: userId }),
    }),

  createGroup: (name: string, memberIds: number[]) =>
    request<import("./types").Conversation>("/api/conversations/group", {
      method: "POST",
      body: JSON.stringify({ name, member_ids: memberIds }),
    }),

  addGroupMember: (conversationId: number, userId: number) =>
    request<import("./types").Conversation>(`/api/conversations/${conversationId}/members`, {
      method: "POST",
      body: JSON.stringify({ user_id: userId }),
    }),

  removeGroupMember: (conversationId: number, userId: number) =>
    request<import("./types").Conversation>(
      `/api/conversations/${conversationId}/members/${userId}`,
      { method: "DELETE" }
    ),

  getMessages: (conversationId: number) =>
    request<import("./types").Message[]>(`/api/conversations/${conversationId}/messages`),

  sendMessage: (conversationId: number, content: string, replyToId?: number) =>
    request<import("./types").Message>(`/api/conversations/${conversationId}/messages`, {
      method: "POST",
      body: JSON.stringify({ content, reply_to_id: replyToId }),
    }),

  markRead: (conversationId: number) =>
    request<{ message: string }>(`/api/conversations/${conversationId}/read`, { method: "POST" }),
};

export { API_URL };
