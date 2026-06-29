export interface User {
  id: number;
  phone?: string;
  username?: string;
  display_name: string;
  avatar_url?: string;
  bio?: string;
  is_online?: boolean;
  last_seen?: string;
}

export interface Participant {
  id: number;
  user: User;
  role: string;
  joined_at: string;
}

export interface Message {
  id: number;
  conversation_id: number;
  sender_id: number;
  sender: User;
  content: string;
  status: "sending" | "sent" | "delivered" | "read";
  reply_to_id?: number;
  created_at: string;
  read_by: number[];
}

export interface Conversation {
  id: number;
  type: "direct" | "group";
  name?: string;
  avatar_url?: string;
  participants: Participant[];
  last_message?: Message;
  unread_count: number;
  updated_at: string;
  created_at: string;
}

export interface Contact {
  id: number;
  contact_user: User;
  nickname?: string;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}
