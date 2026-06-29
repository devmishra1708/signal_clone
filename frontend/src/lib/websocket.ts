import { API_URL } from "./api";
import type { Message } from "./types";

type WSEventHandler = (data: Record<string, unknown>) => void;

class WebSocketClient {
  private ws: WebSocket | null = null;
  private handlers: Map<string, Set<WSEventHandler>> = new Map();
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private token: string | null = null;

  connect(token: string) {
    this.token = token;
    if (this.ws?.readyState === WebSocket.OPEN) return;

    const wsUrl = API_URL.replace("http", "ws");
    this.ws = new WebSocket(`${wsUrl}/ws?token=${token}`);

    this.ws.onopen = () => {
      if (this.reconnectTimer) {
        clearTimeout(this.reconnectTimer);
        this.reconnectTimer = null;
      }
    };

    this.ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        const type = data.type as string;
        const handlers = this.handlers.get(type);
        if (handlers) {
          handlers.forEach((h) => h(data.payload));
        }
        const allHandlers = this.handlers.get("*");
        if (allHandlers) {
          allHandlers.forEach((h) => h(data));
        }
      } catch {
        /* ignore parse errors */
      }
    };

    this.ws.onclose = () => {
      this.ws = null;
      if (this.token) {
        this.reconnectTimer = setTimeout(() => {
          if (this.token) this.connect(this.token);
        }, 3000);
      }
    };
  }

  disconnect() {
    this.token = null;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    this.ws?.close();
    this.ws = null;
  }

  on(event: string, handler: WSEventHandler) {
    if (!this.handlers.has(event)) {
      this.handlers.set(event, new Set());
    }
    this.handlers.get(event)!.add(handler);
    return () => this.handlers.get(event)?.delete(handler);
  }

  send(type: string, payload: Record<string, unknown>) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type, payload }));
    }
  }

  sendMessage(conversationId: number, content: string, replyToId?: number) {
    this.send("send_message", {
      conversation_id: conversationId,
      content,
      reply_to_id: replyToId,
    });
  }

  sendTyping(conversationId: number, isTyping: boolean) {
    this.send("typing", { conversation_id: conversationId, is_typing: isTyping });
  }

  sendRead(conversationId: number) {
    this.send("read", { conversation_id: conversationId });
  }
}

export const wsClient = new WebSocketClient();

export type { Message };
