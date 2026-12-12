'use client';

import { useState, type FormEvent } from 'react';
import ReactMarkdown from 'react-markdown';
import { Send, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ConversationMessage } from '@/types';
import { Avatar } from '../components/Misc';
import { Button } from '../components/Button';

/** One chat turn. AI messages render Markdown (bold, lists, code). */
export function ChatMessage({ message, userName = 'You' }: { message: ConversationMessage; userName?: string }) {
  const ai = message.role === 'assistant';
  const time = new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return (
    <div className={cn('flex gap-3', !ai && 'flex-row-reverse')}>
      {ai ? (
        <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-fg text-canvas" aria-hidden>
          <Sparkles className="h-4 w-4" />
        </span>
      ) : (
        <Avatar name={userName} />
      )}
      <div className={cn('flex max-w-[85%] flex-col gap-1 sm:max-w-[75%]', !ai && 'items-end')}>
        <div
          className={cn(
            'rounded-2xl px-4 py-2.5 text-sm leading-relaxed [overflow-wrap:anywhere] [&_pre]:whitespace-pre-wrap',
            ai ? 'rounded-tl-md border border-line bg-surface text-fg' : 'rounded-tr-md bg-brand text-brand-on',
            '[&_p]:my-1 [&_ul]:my-1 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_strong]:font-semibold [&_code]:rounded [&_code]:bg-surface-2 [&_code]:px-1 [&_code]:font-code [&_code]:text-[13px]',
          )}
        >
          {ai ? <ReactMarkdown>{message.content}</ReactMarkdown> : message.content}
        </div>
        <span className="px-1 text-[11px] text-fg-muted">
          {ai ? 'Questionify' : userName} · {time}
        </span>
      </div>
    </div>
  );
}

/** Shown while the AI is writing its reply. */
export function TypingIndicator() {
  return (
    <div className="flex items-center gap-3" role="status" aria-label="Questionify is typing">
      <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-fg text-canvas" aria-hidden>
        <Sparkles className="h-4 w-4" />
      </span>
      <span className="flex gap-1 rounded-2xl rounded-tl-md border border-line bg-surface px-4 py-3.5">
        {[0, 1, 2].map((i) => (
          <span key={i} className="h-1.5 w-1.5 animate-bounce rounded-full bg-fg-muted" style={{ animationDelay: `${i * 120}ms` }} />
        ))}
      </span>
    </div>
  );
}

export interface ChatComposerProps {
  /** Return a promise to get the text back in the box if sending fails. */
  onSend: (text: string) => void | Promise<unknown>;
  disabled?: boolean;
  placeholder?: string;
  hint?: string;
}

/** Text box and send button. Enter sends; Shift+Enter adds a line. */
export function ChatComposer({ onSend, disabled, placeholder = 'Type your reply…', hint }: ChatComposerProps) {
  const [text, setText] = useState('');
  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    const t = text.trim();
    if (!t || disabled) return;
    setText('');
    Promise.resolve(onSend(t)).catch(() => setText(t));
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-1.5">
      <div className="flex items-end gap-2 rounded-xl border border-line bg-surface p-1.5 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/30">
        <label htmlFor="chat-composer" className="sr-only">
          Your reply
        </label>
        <textarea
          id="chat-composer"
          rows={1}
          value={text}
          disabled={disabled}
          placeholder={placeholder}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          className="max-h-40 min-h-[40px] flex-1 resize-none bg-transparent px-2.5 py-2 text-sm text-fg placeholder:text-fg-muted/80 focus:outline-none"
        />
        <Button type="submit" disabled={disabled || !text.trim()} leftIcon={<Send className="h-4 w-4" />} aria-label="Send">
          <span className="hidden sm:inline">Send</span>
        </Button>
      </div>
      {hint && <p className="px-1 text-xs text-fg-muted">{hint}</p>}
    </form>
  );
}
