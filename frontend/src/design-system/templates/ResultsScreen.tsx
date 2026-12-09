'use client';

import { useMemo, useState } from 'react';
import { RefreshCw, Settings2 } from 'lucide-react';
import type { OutputFormat, Question, QuestionType } from '@/types';
import { questionTypeLabel } from '../components/Badge';
import { Button } from '../components/Button';
import { StatGroup } from '../components/Card';
import { ChipGroup } from '../components/Choice';
import { AppShell, PageBody, PageHeader, type ShellUser } from '../patterns/AppShell';
import { ExportBar, ExportButtons } from '../patterns/Export';
import { QuestionCard } from '../patterns/QuestionCard';

export interface ResultsScreenProps {
  user: ShellUser;
  title: string;
  subtitle: string;
  questions: Question[];
  formats?: OutputFormat[];
}

/** Review, edit, regenerate and export the approved questions. */
export function ResultsScreen({ user, title, subtitle, questions, formats = ['pdf', 'docx', 'json'] }: ResultsScreenProps) {
  const [filter, setFilter] = useState<string[]>(['all']);
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);

  const counts = useMemo(() => {
    const c: Partial<Record<QuestionType, number>> = {};
    questions.forEach((q) => (c[q.type] = (c[q.type] ?? 0) + 1));
    return c;
  }, [questions]);

  const shown = filter[0] === 'all' ? questions : questions.filter((q) => q.type === filter[0]);

  return (
    <AppShell active="history" user={user} mobileTitle="Results" mobileBackHref="/dashboard" hideBottomNav>
      <PageBody className="pb-28 sm:pb-8">
        <PageHeader
          eyebrow="text · completed"
          title={title}
          description={subtitle}
          actions={<ExportButtons formats={formats} onExport={() => undefined} />}
        />

        <StatGroup
          compact
          className="sm:max-w-md"
          stats={[
            { label: 'Approved', value: questions.length },
            { label: 'Rewritten', value: 1 },
            { label: 'Judge score', value: '8.6' },
          ]}
        />

        <div className="flex flex-wrap items-end justify-between gap-3">
          <ChipGroup
            label="Filter by type"
            hideLabel
            mode="single"
            scroll
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'All', meta: questions.length },
              ...(Object.keys(counts) as QuestionType[]).map((t) => ({ value: t, label: questionTypeLabel(t), meta: counts[t] })),
            ]}
          />
          <div className="hidden gap-2 sm:flex">
            {selecting && selected.length > 0 && (
              <Button variant="secondary" leftIcon={<RefreshCw className="h-4 w-4" />}>
                Regenerate {selected.length}
              </Button>
            )}
            <Button variant="ghost" onClick={() => { setSelecting((s) => !s); setSelected([]); }}>
              {selecting ? 'Done' : 'Select'}
            </Button>
            <Button variant="ghost" leftIcon={<Settings2 className="h-4 w-4" />}>Edit requirements</Button>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          {shown.map((q) => (
            <QuestionCard
              key={q.id}
              question={q}
              index={questions.indexOf(q) + 1}
              defaultExpanded={q.id === questions[0]?.id}
              selectable={selecting}
              selected={selected.includes(q.id)}
              onSelectedChange={(on) => setSelected((s) => (on ? [...s, q.id] : s.filter((x) => x !== q.id)))}
              onEdit={() => undefined}
              onRegenerate={() => undefined}
            />
          ))}
        </div>
      </PageBody>
      <ExportBar formats={formats} onExport={() => undefined} secondary={{ label: selecting ? 'Done' : 'Select', onClick: () => setSelecting((s) => !s) }} />
    </AppShell>
  );
}
