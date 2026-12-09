'use client';

import { useState } from 'react';
import { ArrowRight, Code2, FileText } from 'lucide-react';
import type { DifficultyLevel, QuestionType } from '@/types';
import { Button } from '../components/Button';
import { Card, CardHeader } from '../components/Card';
import { ChipGroup, RadioCardGroup, SegmentedControl, Switch } from '../components/Choice';
import { Select, TextArea, TextField } from '../components/Field';
import { Stepper } from '../components/Misc';
import { AppShell, PageBody, PageHeader, type ShellUser } from '../patterns/AppShell';

export interface GenerateScreenProps {
  user: ShellUser;
  /** Which form to open on. */
  initialMode?: 'text' | 'coding';
  /** Prefill the source box (stories). */
  sampleSource?: string;
}

const TYPES: { value: QuestionType; label: string }[] = [
  { value: 'mcq', label: 'Multiple choice' },
  { value: 'short_answer', label: 'Short answer' },
  { value: 'long_answer', label: 'Long answer' },
  { value: 'true_false', label: 'True/False' },
  { value: 'fill_blank', label: 'Fill in the blank' },
];

/** Step 1 of a generation: source and requirements, for text or coding questions. */
export function GenerateScreen({ user, initialMode = 'text', sampleSource = '' }: GenerateScreenProps) {
  const [mode, setMode] = useState(initialMode);
  const [source, setSource] = useState(sampleSource);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('auto');
  const [types, setTypes] = useState<QuestionType[]>(['mcq', 'short_answer']);
  const [langs, setLangs] = useState<string[]>(['python', 'java']);
  const [judge0, setJudge0] = useState(true);
  const [similarity, setSimilarity] = useState(false);
  const text = mode === 'text';

  return (
    <AppShell active={text ? 'text' : 'coding'} user={user} mobileTitle="New generation" mobileBackHref="/dashboard">
      <PageBody width="narrow">
        <div className="flex flex-col gap-4">
          <Stepper steps={['Source', 'Clarify', 'Generate']} current={0} />
          <PageHeader title="New generation" description={text ? 'Paste your material and say what you need. A short chat with the AI comes next.' : 'Paste a job description. We pull out the skills, then write problems to match.'} />
        </div>

        <SegmentedControl
          label="Question kind"
          size="md"
          fullWidth
          value={mode}
          onChange={setMode}
          options={[
            { value: 'text', label: 'Text questions' },
            { value: 'coding', label: 'Coding questions' },
          ]}
        />

        <Card padding="lg" as="section" className="flex flex-col gap-5">
          <CardHeader title={<span className="flex items-center gap-2">{text ? <FileText className="h-[18px] w-[18px] text-brand-fg" aria-hidden /> : <Code2 className="h-[18px] w-[18px] text-success-fg" aria-hidden />}{text ? 'Source material' : 'Job description'}</span>} description={text ? 'Lecture notes, a textbook chapter, an article — up to 50,000 characters.' : 'Paste the full JD, including responsibilities and required skills.'} />
          <TextArea
            label={text ? 'Source material' : 'Job description'}
            hideLabel
            rows={8}
            showCount
            value={source}
            onChange={(e) => setSource(e.target.value)}
            placeholder={text ? 'Paste your source content here…' : 'Paste the job description here…'}
            hint={text ? 'Tip: more context gives more varied questions.' : undefined}
          />
        </Card>

        <Card padding="lg" as="section" className="flex flex-col gap-5">
          <CardHeader title="Requirements" />
          {text ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Topic" labelNote="optional" placeholder="e.g. Operating systems" />
                <TextField label="Use" labelNote="optional" placeholder="e.g. Mid-term exam" />
              </div>
              <RadioCardGroup
                label="Difficulty"
                value={difficulty}
                onChange={setDifficulty}
                options={[
                  { value: 'auto', label: 'Auto', description: 'The AI decides' },
                  { value: 'easy', label: 'Easy', description: 'Recall and understanding' },
                  { value: 'medium', label: 'Medium', description: 'Application and analysis' },
                  { value: 'hard', label: 'Hard', description: 'Evaluation and synthesis' },
                ]}
              />
              <ChipGroup label="Question types" options={TYPES} value={types} onChange={setTypes} />
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Number of questions" type="number" inputMode="numeric" min={1} max={50} defaultValue={10} hint="1–50" />
              </div>
              <TextArea label="Anything else?" labelNote="optional" rows={3} placeholder="e.g. Avoid questions on deadlock detection algorithms." />
            </>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Role" placeholder="e.g. Backend engineer" />
                <Select
                  label="Experience level"
                  defaultValue="mid"
                  options={[
                    { value: 'junior', label: 'Junior' },
                    { value: 'mid', label: 'Mid level' },
                    { value: 'senior', label: 'Senior' },
                    { value: 'lead', label: 'Lead' },
                  ]}
                />
                <TextField label="Number of problems" type="number" inputMode="numeric" min={1} max={15} placeholder="1–15" hint="Required. 1 to 15." />
                <Select
                  label="Difficulty"
                  defaultValue="auto"
                  options={[
                    { value: 'auto', label: 'Match the JD' },
                    { value: 'Easy', label: 'Easy' },
                    { value: 'Medium', label: 'Medium' },
                    { value: 'Hard', label: 'Hard' },
                  ]}
                />
              </div>
              <ChipGroup
                label="Solution languages"
                value={langs}
                onChange={setLangs}
                options={[
                  { value: 'python', label: 'Python' },
                  { value: 'javascript', label: 'JavaScript' },
                  { value: 'java', label: 'Java' },
                  { value: 'cpp', label: 'C++' },
                  { value: 'c', label: 'C' },
                ]}
              />
              <div className="flex flex-col gap-4 rounded-lg bg-surface-2 p-4">
                <Switch label="Run solutions on Judge0" description="A problem is approved only when every solution passes its tests." checked={judge0} onChange={setJudge0} />
                <Switch label="Check similarity" description="Flag problems too close to ones you already have (OpenAI embeddings)." checked={similarity} onChange={setSimilarity} />
              </div>
            </>
          )}
        </Card>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" size="lg">Cancel</Button>
          <Button size="lg" rightIcon={<ArrowRight className="h-[18px] w-[18px]" />} disabled={!source.trim()}>
            {text ? 'Continue to clarify' : 'Generate problems'}
          </Button>
        </div>
      </PageBody>
    </AppShell>
  );
}
