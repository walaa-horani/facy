"use client";

import { useEffect, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { Send, Sparkles, X } from "lucide-react";

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function FacyChatDrawer({ open, onClose }: Props) {
  const [input, setInput] = useState("");
  const { messages, sendMessage, status } = useChat({
    transport: new DefaultChatTransport({ api: "/api/chat" }),
  });
  const bottomRef = useRef<HTMLDivElement>(null);
  const isLoading = status === "streaming" || status === "submitted";

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    const text = input.trim();
    setInput("");
    await sendMessage({ text });
  };

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 bg-black/40 z-40"
          onClick={onClose}
        />
      )}

      <div
        className={`fixed right-0 top-0 h-screen w-[400px] bg-[var(--bg)] border-l border-[var(--border)] z-50 flex flex-col transition-transform duration-300 ease-in-out ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="border-b border-[var(--border)] px-4 py-3 flex items-center gap-2 flex-shrink-0">
          <Sparkles size={20} className="text-purple-400" />
          <h2 className="font-bold text-xl gradient-text">facy AI</h2>
          <span className="text-xs gradient-bg text-white px-2 py-0.5 rounded-full font-bold">
            PRO
          </span>
          <button
            onClick={onClose}
            className="ml-auto w-8 h-8 rounded-full flex items-center justify-center hover:bg-[var(--bg-hover)] text-[var(--text-muted)] transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 && (
            <div className="text-center text-[var(--text-muted)] mt-16">
              <Sparkles size={48} className="mx-auto mb-4 text-purple-400 opacity-50" />
              <p className="text-lg font-medium">Chat with facy AI</p>
              <p className="text-sm mt-1">Ask me anything, get ideas, or just chat.</p>
            </div>
          )}

          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
            >
              {m.role === "assistant" && (
                <div className="w-8 h-8 rounded-full gradient-bg flex items-center justify-center text-white font-black text-sm mr-2 flex-shrink-0 mt-0.5">
                  f
                </div>
              )}
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                  m.role === "user"
                    ? "gradient-bg text-white rounded-br-sm"
                    : "bg-[var(--bg-card)] text-[var(--text)] rounded-bl-sm"
                }`}
              >
                {m.parts
                  .filter((p) => p.type === "text")
                  .map((p, i) => (
                    <span key={i}>{(p as { type: "text"; text: string }).text}</span>
                  ))}
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex justify-start">
              <div className="w-8 h-8 rounded-full gradient-bg flex items-center justify-center text-white font-black text-sm mr-2 flex-shrink-0">
                f
              </div>
              <div className="bg-[var(--bg-card)] rounded-2xl rounded-bl-sm px-4 py-3">
                <div className="flex gap-1">
                  <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce [animation-delay:0ms]" />
                  <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce [animation-delay:150ms]" />
                  <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce [animation-delay:300ms]" />
                </div>
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="border-t border-[var(--border)] p-4 flex gap-3 flex-shrink-0"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Message facy AI…"
            disabled={isLoading}
            className="flex-1 bg-[var(--bg-card)] border border-[var(--border)] rounded-full px-4 py-2.5 text-sm outline-none focus:border-purple-500 transition-colors disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="gradient-bg text-white w-10 h-10 rounded-full flex items-center justify-center disabled:opacity-50 hover:opacity-90 transition-opacity flex-shrink-0"
          >
            <Send size={16} />
          </button>
        </form>
      </div>
    </>
  );
}
