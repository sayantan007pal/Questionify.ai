'use client';

import { useState } from 'react';
import { FileCode2, History, ListChecks, Play, ScrollText } from 'lucide-react';
import type { CodingLanguage } from '@/types';
import { Badge, DifficultyBadge, StatusBadge } from '../components/Badge';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { TabPanel, Tabs } from '../components/Tabs';
import { AppShell, PageBody, type ShellUser } from '../patterns/AppShell';
import { CodeBlock, JudgeScore, TestCaseList, type JudgeCriterion, type TestCaseView } from '../patterns/Code';

export interface CodingQuestionScreenProps {
  user: ShellUser;
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  tags: string[];
  statement: string;
  constraints: string[];
  inputFormat: string;
  outputFormat: string;
  starterCode: Partial<Record<CodingLanguage, string>>;
  solutionCode: Partial<Record<CodingLanguage, string>>;
  testCases: TestCaseView[];
  judge: { overall: number; criteria: JudgeCriterion[] };
}

type Tab = 'problem' | 'solutions' | 'tests' | 'history';

/** One coding problem: statement, solutions in five languages, tests and the judge's scores. */
export function CodingQuestionScreen(p: CodingQuestionScreenProps) {
  const [tab, setTab] = useState<Tab>('problem');

  return (
    <AppShell active="coding" user={p.user} mobileTitle={p.title} mobileBackHref="/generate-coding">
      <PageBody>
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-2">
            <span className="font-code text-[11px] uppercase tracking-[0.06em] text-fg-muted">coding · problem 1 of 3</span>
            <h1 className="font-heading text-2xl font-semibold tracking-tight text-fg sm:text-[28px]">{p.title}</h1>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status="approved" />
              <DifficultyBadge level={p.difficulty} />
              {p.tags.map((t) => (
                <Badge key={t} tone="brand">{t}</Badge>
              ))}
            </div>
          </div>
          <Button leftIcon={<Play className="h-4 w-4" />} className="w-full sm:w-auto">Run all tests</Button>
        </header>

        <Tabs
          label="Problem sections"
          idPrefix="cq"
          value={tab}
          onChange={setTab}
          items={[
            { value: 'problem', label: 'Problem', icon: <ScrollText className="h-4 w-4" aria-hidden /> },
            { value: 'solutions', label: 'Solutions', icon: <FileCode2 className="h-4 w-4" aria-hidden />, meta: 5 },
            { value: 'tests', label: 'Tests', icon: <ListChecks className="h-4 w-4" aria-hidden />, meta: p.testCases.length },
            { value: 'history', label: 'Judge', icon: <History className="h-4 w-4" aria-hidden /> },
          ]}
        />

        <TabPanel idPrefix="cq" value="problem" active={tab === 'problem'} className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-4">
            <Card padding="lg" className="flex flex-col gap-3">
              <h2 className="font-heading text-base font-semibold text-fg">Problem</h2>
              <p className="whitespace-pre-line text-[15px] leading-relaxed text-fg">{p.statement}</p>
            </Card>
            <Card padding="lg" className="flex flex-col gap-3">
              <h2 className="font-heading text-base font-semibold text-fg">Constraints</h2>
              <ul className="flex flex-col gap-1.5">
                {p.constraints.map((c) => (
                  <li key={c} className="font-code text-[13px] text-fg">{c}</li>
                ))}
              </ul>
            </Card>
            <div className="grid gap-4 sm:grid-cols-2">
              <Card className="flex flex-col gap-2">
                <h2 className="text-sm font-semibold text-fg">Input</h2>
                <p className="text-sm text-fg-muted">{p.inputFormat}</p>
              </Card>
              <Card className="flex flex-col gap-2">
                <h2 className="text-sm font-semibold text-fg">Output</h2>
                <p className="text-sm text-fg-muted">{p.outputFormat}</p>
              </Card>
            </div>
          </div>
          <div className="flex min-w-0 flex-col gap-3">
            <h2 className="font-heading text-base font-semibold text-fg">Starter code</h2>
            <CodeBlock code={p.starterCode} />
          </div>
        </TabPanel>

        <TabPanel idPrefix="cq" value="solutions" active={tab === 'solutions'}>
          <CodeBlock title="Reference solution" code={p.solutionCode} results={{ python: 'passed', javascript: 'passed', java: 'passed', cpp: 'passed', c: 'passed' }} />
        </TabPanel>

        <TabPanel idPrefix="cq" value="tests" active={tab === 'tests'}>
          <TestCaseList cases={p.testCases} />
        </TabPanel>

        <TabPanel idPrefix="cq" value="history" active={tab === 'history'}>
          <JudgeScore overall={p.judge.overall} criteria={p.judge.criteria} decision="approved" attempt={1} />
        </TabPanel>
      </PageBody>
    </AppShell>
  );
}
