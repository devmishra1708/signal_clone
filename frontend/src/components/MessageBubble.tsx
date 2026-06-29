import type { Message } from "@/lib/types";
import { formatMessageTime } from "@/lib/utils";

interface MessageBubbleProps {
  message: Message;
  isOwn: boolean;
  showSender?: boolean;
}

function StatusIcon({ status }: { status: string }) {
  if (status === "sending") {
    return (
      <svg className="w-3.5 h-3.5 text-white/60" viewBox="0 0 16 16" fill="currentColor">
        <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" fill="none" opacity="0.5" />
      </svg>
    );
  }
  if (status === "sent") {
    return (
      <svg className="w-4 h-3.5 text-white/70" viewBox="0 0 16 11" fill="none">
        <path d="M1 5.5L5 9.5L15 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (status === "delivered") {
    return (
      <svg className="w-4 h-3.5 text-white/70" viewBox="0 0 16 11" fill="none">
        <path d="M1 5.5L4 8.5L8 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M5 5.5L8 8.5L15 1.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg className="w-4 h-3.5 text-signal-blue-light" viewBox="0 0 16 11" fill="none">
      <path d="M1 5.5L4 8.5L8 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5 5.5L8 8.5L15 1.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function MessageBubble({ message, isOwn, showSender }: MessageBubbleProps) {
  return (
    <div className={`flex ${isOwn ? "justify-end" : "justify-start"} mb-1`}>
      <div className={`max-w-[75%] ${isOwn ? "items-end" : "items-start"} flex flex-col`}>
        {showSender && !isOwn && (
          <span className="text-xs text-signal-blue font-medium mb-0.5 ml-3">
            {message.sender.display_name}
          </span>
        )}
        <div
          className={`relative px-3 py-2 rounded-2xl text-[15px] leading-snug ${
            isOwn
              ? "bg-signal-blue text-white rounded-br-md"
              : "bg-signal-gray-200 text-signal-gray-900 rounded-bl-md"
          }`}
        >
          <p className="break-words whitespace-pre-wrap">{message.content}</p>
          <div
            className={`flex items-center gap-1 mt-0.5 ${
              isOwn ? "justify-end" : "justify-start"
            }`}
          >
            <span className={`text-[10px] ${isOwn ? "text-white/60" : "text-signal-gray-500"}`}>
              {formatMessageTime(message.created_at)}
            </span>
            {isOwn && <StatusIcon status={message.status} />}
          </div>
        </div>
      </div>
    </div>
  );
}
