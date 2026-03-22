'use client';

import { useState, useRef, useEffect, FormEvent } from 'react';
import { Send, Loader2, MessageCircle } from 'lucide-react';
import type { EnrichedFilm, ChatMessage } from '@/lib/types';

interface Props {
  films: EnrichedFilm[];
  onSlugsFound: (slugs: string[]) => void;
}

export default function ChatPanel({ films, onSlugsFound }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || streaming) return;

    const userMsg: ChatMessage = { role: 'user', content: text };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput('');
    setStreaming(true);

    const assistantMsg: ChatMessage = { role: 'assistant', content: '' };
    setMessages((prev) => [...prev, assistantMsg]);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ films, messages: newMessages }),
      });

      if (!res.ok || !res.body) {
        setMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1] = { role: 'assistant', content: 'Sorry, something went wrong.' };
          return updated;
        });
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let fullText = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        fullText += decoder.decode(value, { stream: true });
        setMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1] = { role: 'assistant', content: fullText };
          return updated;
        });
      }

      // Extract slugs from response
      const match = fullText.match(/<slugs>\s*([\s\S]*?)\s*<\/slugs>/);
      if (match) {
        try {
          const slugs = JSON.parse(match[1]) as string[];
          const validSlugs = new Set(films.map((f) => f.slug));
          onSlugsFound(slugs.filter((s) => validSlugs.has(s)));
        } catch { /* ignore parse errors */ }
      }
    } finally {
      setStreaming(false);
    }
  }

  return (
    <div className="flex flex-col h-[480px] rounded-2xl border border-white/10 bg-white/5 overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-white/10">
        <MessageCircle className="w-4 h-4 text-accent" />
        <span className="text-sm font-medium text-white">Ask AI</span>
        <span className="text-xs text-white/30 ml-1">— from your watchlist only</span>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {messages.length === 0 && (
          <p className="text-xs text-white/30 text-center pt-8">
            Ask me what to watch — I&apos;ll pick from your watchlist.
          </p>
        )}
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[80%] px-3 py-2 rounded-xl text-sm leading-relaxed whitespace-pre-wrap ${
                msg.role === 'user'
                  ? 'bg-accent text-black'
                  : 'bg-white/10 text-white/90'
              }`}
            >
              {/* Hide the slugs block from display */}
              {msg.content.replace(/<slugs>[\s\S]*?<\/slugs>/g, '').trim() ||
                (streaming && i === messages.length - 1 ? (
                  <span className="opacity-50">…</span>
                ) : null)}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="flex gap-2 px-4 py-3 border-t border-white/10">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="What are you in the mood for?"
          disabled={streaming}
          className="flex-1 px-3 py-2 rounded-lg bg-white/8 border border-white/15 text-white placeholder:text-white/30 text-sm focus:outline-none focus:border-accent transition-colors disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={streaming || !input.trim()}
          className="p-2 rounded-lg bg-accent text-black hover:bg-accent/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {streaming ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        </button>
      </form>
    </div>
  );
}
