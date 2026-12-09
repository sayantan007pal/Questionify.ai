'use client';

import { useState } from 'react';
import { ArrowLeft, Sparkles } from 'lucide-react';
import type { ConversationMessage } from '@/types';
import { Badge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Stepper } from '../components/Misc';
import { AppShell, PageBody, type ShellUser } from '../patterns/AppShell';
import { ChatComposer, ChatMessage, TypingIndicator } from '../patterns/Chat';

export interface ReviewScreenProps {
  user: ShellUser;
  messages: ConversationMessage[];
  /** The AI says it has enough context to start. */
  ready: boolean;
  rounds: number;
  maxRounds?: number;
}

/** Step 2: the AI asks about audience and mix before writing anything. */
export function ReviewScreen({ user, messages: initial, ready, rounds, maxRounds = 3 }: ReviewScreenProps) {
  const [messages, setMessages] = useState(initial);
  const [typing, setTyping] = useState(false);
  const send = (t: string) => {
    setMessages((m) => [...m, { role: 'user', content: t, timestamp: new Date().toISOString() }]);
    setTyping(true);
    setTimeout(() => setTyping(false), 1200);
  };

  return (
    <AppShell active="text" user={user} mobileTitle="Clarify" mobileBackHref="/generate" hideBottomNav>
      <PageBody width="narrow" className="pb-36 sm:pb-8">
        <div className="flex flex-col gap-4">
          <Stepper steps={['Source', 'Clarify', 'Generate']} current={1} />
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-col gap-1">
              <h1 className="font-heading text-2xl font-semibold tracking-tight text-fg sm:text-[28px]">A few questions first</h1>
              <p className="text-sm text-fg-muted">Answer so the questions fit your class. You can skip once the AI is ready.</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-code text-xs text-fg-muted">
                round {rounds}/{maxRounds}
              </span>
              {ready ? <Badge tone="success">AI ready</Badge> : <Badge tone="violet">Needs more context</Badge>}
            </div>
          </div>
        </div>

        <Card padding="none" className="flex flex-col">
          <div className="flex flex-col gap-5 p-4 sm:p-6" aria-live="polite">
            {messages.map((m, i) => (
              <ChatMessage key={i} message={m} userName={user.name} />
            ))}
            {typing && <TypingIndicator />}
          </div>
          <div className="border-t border-line-subtle p-3 sm:p-4">
            <ChatComposer onSend={send} disabled={typing} hint="Enter sends · Shift + Enter for a new line" />
          </div>
        </Card>

        <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-line bg-surface px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-3 sm:static sm:justify-between sm:border-0 sm:bg-transparent sm:p-0">
          <Button variant="secondary" size="lg" leftIcon={<ArrowLeft className="h-[18px] w-[18px]" />} className="flex-1 sm:flex-none">
            <span className="sm:hidden">Back</span>
            <span className="hidden sm:inline">Back to source</span>
          </Button>
          <Button size="lg" disabled={!ready} leftIcon={<Sparkles className="h-[18px] w-[18px]" />} className="flex-[2] sm:flex-none">
            Generate questions
          </Button>
        </div>
      </PageBody>
    </AppShell>
  );
}
