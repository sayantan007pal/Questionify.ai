'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { ArrowLeft, FileCode2, History, ListChecks, Loader2, Play, ScrollText, SearchX } from 'lucide-react';
import { AppFrame } from '@/components/AppFrame';
import { Badge, DifficultyBadge, StatusBadge, type BadgeTone } from '@/design-system/components/Badge';
import { Button } from '@/design-system/components/Button';
import { Card } from '@/design-system/components/Card';
import { EmptyState } from '@/design-system/components/Misc';
import { TabPanel, Tabs } from '@/design-system/components/Tabs';
import { PageBody } from '@/design-system/patterns/AppShell';
import { CodeBlock, JudgeScore, LANGUAGE_LABELS, TestCaseList } from '@/design-system/patterns/Code';
import { toPipelineStatus } from '@/lib/pipeline';
import { formatDate } from '@/lib/utils';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { executeAllTests, executeCode, fetchCodingQuestion } from '@/store/slices/codingQuestionsSlice';
import type { CodingLanguage, CodingQuestion } from '@/types';
import { codeResults, judgeView, presentCode, runStatus, testResults, type RunResult } from '../../coding';

type Tab = 'problem' | 'solutions' | 'tests' | 'history';
type Feedback = CodingQuestion['evaluationHistory'][number]['feedback'];

const LANGS = Object.keys(LANGUAGE_LABELS) as CodingLanguage[];
const SEVERITY_TONE: Record<string, BadgeTone> = { high: 'danger', medium: 'warning', low: 'neutral' };
const NOT_FOUND = 'The requested question could not be found.';
const errorText = (err: unknown, fallback: string) => (typeof err === 'string' && err ? err : fallback);

export default function CodingQuestionPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const params = useParams();
  const id = params.id as string;
  const questionId = params.questionId as string;
  const selectedQuestion = useAppSelector((s) => s.codingQuestions.selectedQuestion);
  // The store may still hold the last problem viewed.
  const question = selectedQuestion?.questionId === questionId ? selectedQuestion : null;

  const [tab, setTab] = useState<Tab>('problem');
  const [lang, setLang] = useState<CodingLanguage>('python');
  const [running, setRunning] = useState<CodingLanguage | 'all' | null>(null);
  const [results, setResults] = useState<RunResult[]>([]);
  const [notFound, setNotFound] = useState<string | null>(null);

  useEffect(() => {
    if (!questionId) return;
    let live = true;
    setNotFound(null);
    dispatch(fetchCodingQuestion(questionId))
      .unwrap()
      .then((q) => live && !q && setNotFound(NOT_FOUND))
      .catch((err) => live && setNotFound(errorText(err, NOT_FOUND)));
    return () => {
      live = false;
    };
  }, [questionId, dispatch]);

  const resultsHref = `/generate-coding/${id}/results`;

  if (!question) {
    return (
      <AppFrame active="coding" mobileTitle="Problem" mobileBackHref={resultsHref}>
        <PageBody width="narrow">
          {notFound ? (
            <EmptyState
              icon={<SearchX className="h-5 w-5" aria-hidden />}
              title="Question not found"
              description={notFound}
              action={<Button onClick={() => router.push(resultsHref)}>Back to results</Button>}
            />
          ) : (
            <p role="status" className="flex items-center justify-center gap-2 py-16 text-sm text-fg-muted">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              Loading question…
            </p>
          )}
        </PageBody>
      </AppFrame>
    );
  }

  const starter = presentCode(question.starterCode);
  const solutions = presentCode(question.solutionCode);
  const solutionLangs = LANGS.filter((l) => solutions[l] !== undefined);
  // The language the solution block shows (it falls back to its first tab).
  const runLang = solutionLangs.includes(lang) ? lang : solutionLangs[0];
  const testCases = question.testCases ?? [];
  // Runs of languages without a solution say nothing about the test cases.
  const perTest = testResults(testCases.length, results.filter((r) => solutions[r.language as CodingLanguage] !== undefined));
  const history = [...(question.evaluationHistory ?? [])].reverse();
  const runs = [...results].sort((a, b) => LANGS.indexOf(a.language as CodingLanguage) - LANGS.indexOf(b.language as CodingLanguage));

  const runAll = async () => {
    setRunning('all');
    try {
      const data = await dispatch(executeAllTests(question.questionId)).unwrap();
      const list: RunResult[] = data?.results ?? [];
      setResults(list);
      const passed = list.filter((r) => r.status === 'accepted').length;
      if (passed === list.length) toast.success(`All ${list.length} language solutions passed!`);
      else toast.error(`${passed}/${list.length} language solutions passed`);
    } catch (err) {
      toast.error(errorText(err, 'Failed to execute tests'));
    } finally {
      setRunning(null);
    }
  };

  const runOne = async () => {
    if (!runLang) return;
    setRunning(runLang);
    try {
      const result: RunResult = await dispatch(executeCode({ questionId: question.questionId, language: runLang })).unwrap();
      setResults((prev) => [...prev.filter((r) => r.language !== runLang), { ...result, language: runLang }]);
      if (result.status === 'accepted') toast.success(`${LANGUAGE_LABELS[runLang]} solution passed!`);
      else toast.error(`${LANGUAGE_LABELS[runLang]}: ${runStatus(result.status).label}`);
    } catch (err) {
      toast.error(errorText(err, 'Failed to execute'));
    } finally {
      setRunning(null);
    }
  };

  return (
    <AppFrame active="coding" mobileTitle={question.title} mobileBackHref={resultsHref}>
      <PageBody>
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-2">
            <Link href={resultsHref} className="hidden w-fit items-center gap-1.5 text-[13px] text-fg-muted hover:text-fg lg:inline-flex">
              <ArrowLeft className="h-4 w-4" aria-hidden />
              Results
            </Link>
            <span className="font-code text-[11px] uppercase tracking-[0.06em] text-fg-muted">coding · problem {(question.order ?? 0) + 1}</span>
            <h1 className="break-words font-heading text-2xl font-semibold tracking-tight text-fg sm:text-[28px]">{question.title}</h1>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={toPipelineStatus(question.status)} />
              {question.difficulty && <DifficultyBadge level={question.difficulty} />}
              {question.topic_tags?.map((t) => (
                <Badge key={t} tone="brand">
                  {t}
                </Badge>
              ))}
            </div>
          </div>
          <Button
            leftIcon={<Play className="h-4 w-4" />}
            className="h-11 w-full sm:h-10 sm:w-auto"
            loading={running === 'all'}
            disabled={running !== null || question.status !== 'approved'}
            onClick={runAll}
          >
            Run all tests
          </Button>
        </header>

        <Tabs
          label="Problem sections"
          idPrefix="cq"
          value={tab}
          onChange={setTab}
          items={[
            { value: 'problem', label: 'Problem', icon: <ScrollText className="h-4 w-4" aria-hidden /> },
            { value: 'solutions', label: 'Solutions', icon: <FileCode2 className="h-4 w-4" aria-hidden />, meta: solutionLangs.length },
            { value: 'tests', label: 'Tests', icon: <ListChecks className="h-4 w-4" aria-hidden />, meta: testCases.length },
            { value: 'history', label: 'Judge', icon: <History className="h-4 w-4" aria-hidden />, meta: history.length },
          ]}
        />

        <TabPanel idPrefix="cq" value="problem" active={tab === 'problem'} className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-4">
            <Card padding="lg" className="flex flex-col gap-3">
              <h2 className="font-heading text-base font-semibold text-fg">Problem</h2>
              {/* The backend writes the statement as plain text, so keep its spacing and render no Markdown. */}
              <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed text-fg">{question.content}</p>
            </Card>
            {question.constraints?.length > 0 && (
              <Card padding="lg" className="flex flex-col gap-3">
                <h2 className="font-heading text-base font-semibold text-fg">Constraints</h2>
                <ul className="flex flex-col gap-1.5">
                  {question.constraints.map((c, i) => (
                    <li key={i} className="break-words font-code text-[13px] text-fg">
                      {c}
                    </li>
                  ))}
                </ul>
              </Card>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <Card className="flex flex-col gap-2">
                <h2 className="text-sm font-semibold text-fg">Input</h2>
                <p className="whitespace-pre-line break-words text-sm text-fg-muted">{question.inputFormat || 'Not specified'}</p>
              </Card>
              <Card className="flex flex-col gap-2">
                <h2 className="text-sm font-semibold text-fg">Output</h2>
                <p className="whitespace-pre-line break-words text-sm text-fg-muted">{question.outputFormat || 'Not specified'}</p>
              </Card>
            </div>
          </div>
          <div className="flex min-w-0 flex-col gap-3">
            <h2 className="font-heading text-base font-semibold text-fg">Starter code</h2>
            {Object.keys(starter).length > 0 ? <CodeBlock code={starter} language={lang} onLanguageChange={setLang} /> : <p className="text-sm text-fg-muted">No starter code available.</p>}
          </div>
        </TabPanel>

        <TabPanel idPrefix="cq" value="solutions" active={tab === 'solutions'} className="flex flex-col gap-4">
          {runLang ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-fg-muted">Run a reference solution against every test case on Judge0.</p>
                <Button variant="secondary" leftIcon={<Play className="h-4 w-4" />} className="h-11 w-full sm:h-10 sm:w-auto" loading={running === runLang} disabled={running !== null} onClick={runOne}>
                  Run {LANGUAGE_LABELS[runLang]}
                </Button>
              </div>
              <CodeBlock title="Reference solution" code={solutions} results={codeResults(results)} language={lang} onLanguageChange={setLang} />
            </>
          ) : (
            <EmptyState icon={<FileCode2 className="h-5 w-5" aria-hidden />} title="No solutions available" />
          )}
          {runs.length > 0 && (
            <Card padding="none" as="section" aria-labelledby="cq-runs">
              <h2 id="cq-runs" className="border-b border-line-subtle px-4 py-3 font-heading text-base font-semibold text-fg sm:px-5">
                Last run
              </h2>
              <ul className="divide-y divide-line-subtle">
                {runs.map((r) => {
                  const s = runStatus(r.status);
                  const failedAt = s.status === 'failed' && r.testsRun !== undefined ? r.testsRun : undefined;
                  return (
                    <li key={r.language} className="flex flex-col gap-2 px-4 py-3 sm:px-5">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                        <span className="w-24 font-medium text-fg">{LANGUAGE_LABELS[r.language as CodingLanguage] ?? r.language}</span>
                        <StatusBadge status={s.status} label={s.label} />
                        {r.testsRun !== undefined && (
                          <span className="text-fg-muted">
                            {r.testsPassed ?? 0}/{testCases.length} tests passed{failedAt !== undefined && ` · failed on #${failedAt}`}
                          </span>
                        )}
                        {r.executionTimeMs !== undefined && <span className="ml-auto font-code text-xs text-fg-muted">{r.executionTimeMs} ms</span>}
                      </div>
                      {r.error && <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg bg-danger-soft px-3 py-2 font-code text-xs text-danger-fg">{r.error}</pre>}
                      {r.status === 'wrong_answer' && (
                        <div className="grid gap-2 text-xs sm:grid-cols-2">
                          {(
                            [
                              ['Expected', r.expectedOutput],
                              ['Got', r.actualOutput],
                            ] as const
                          ).map(([label, value]) => (
                            <div key={label} className="flex min-w-0 flex-col gap-1">
                              <span className="font-medium text-fg-muted">{label}</span>
                              <pre className="overflow-x-auto rounded-lg bg-surface-2 px-3 py-2 font-code text-fg">{value || ' '}</pre>
                            </div>
                          ))}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </Card>
          )}
        </TabPanel>

        <TabPanel idPrefix="cq" value="tests" active={tab === 'tests'}>
          {testCases.length === 0 ? (
            <EmptyState icon={<ListChecks className="h-5 w-5" aria-hidden />} title="No test cases available" />
          ) : (
            <TestCaseList
              cases={testCases.map((tc, i) => ({ input: tc.input || 'N/A', expectedOutput: tc.expectedOutput || 'N/A', explanation: tc.description, result: perTest[i] }))}
            />
          )}
        </TabPanel>

        <TabPanel idPrefix="cq" value="history" active={tab === 'history'} className="flex flex-col gap-6">
          {history.length === 0 ? (
            <EmptyState icon={<History className="h-5 w-5" aria-hidden />} title="No evaluation history available" />
          ) : (
            history.map((e) => (
              <section key={`${e.attemptNumber}-${e.evaluatedAt}`} className="flex flex-col gap-3">
                <h2 className="font-heading text-base font-semibold text-fg">
                  Attempt {e.attemptNumber} <span className="text-xs font-normal text-fg-muted">· {formatDate(e.evaluatedAt)}</span>
                </h2>
                <JudgeScore {...judgeView(e)} />
                <JudgeFeedback feedback={e.feedback} />
              </section>
            ))
          )}
        </TabPanel>
      </PageBody>
    </AppFrame>
  );
}

/** The judge's issues, required changes and suggestions for one attempt. */
function JudgeFeedback({ feedback }: { feedback: Feedback }) {
  const issues = feedback?.issues ?? [];
  const lists: [string, string[]][] = [
    ['Required changes', feedback?.requiredChanges ?? []],
    ['Suggestions', feedback?.suggestions ?? []],
  ];
  if (issues.length === 0 && lists.every(([, items]) => items.length === 0)) return null;
  return (
    <Card className="flex flex-col gap-4">
      {issues.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold text-fg">Issues found</h3>
          <ul className="flex flex-col gap-2">
            {issues.map((issue, i) => (
              <li key={i} className="flex flex-col gap-1 rounded-lg bg-surface-2 px-3 py-2.5">
                <span className="flex flex-wrap items-center gap-2">
                  <Badge tone={SEVERITY_TONE[issue.severity] ?? 'neutral'} mono>
                    {issue.severity}
                  </Badge>
                  <span className="text-xs capitalize text-fg-muted">{issue.category.replace(/_/g, ' ')}</span>
                </span>
                <p className="text-sm text-fg">{issue.description}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
      {lists.map(
        ([title, items]) =>
          items.length > 0 && (
            <div key={title} className="flex flex-col gap-2">
              <h3 className="text-sm font-semibold text-fg">{title}</h3>
              <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm text-fg">
                {items.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          ),
      )}
    </Card>
  );
}
