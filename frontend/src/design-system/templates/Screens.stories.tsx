import type { Meta, StoryObj } from '@storybook/react';
import { codingStages, mockConversation, mockGenerations, mockJudge, mockQuestions, mockStarterCode, mockTestCases, mockUser, textStages } from '../mocks';
import { AuthScreen } from './AuthScreen';
import { CodingQuestionScreen } from './CodingQuestionScreen';
import { DashboardScreen } from './DashboardScreen';
import { GenerateScreen } from './GenerateScreen';
import { LandingScreen } from './LandingScreen';
import { ProgressScreen } from './ProgressScreen';
import { ResultsScreen } from './ResultsScreen';
import { ReviewScreen } from './ReviewScreen';

/**
 * Full screens built only from design-system parts, with sample data.
 * Each has Laptop, Mobile and Dark stories; use the toolbar to try other sizes and themes.
 */
const meta = { title: 'Screens', parameters: { layout: 'fullscreen' } } satisfies Meta;
export default meta;
type Story = StoryObj;

const laptop = { viewport: { defaultViewport: 'laptop' } };
const mobile = { viewport: { defaultViewport: 'mobile' } };
const dark = { theme: 'dark' };

const dashboard = () => <DashboardScreen user={mockUser} generations={mockGenerations} liveStages={{ gen_8f21: textStages, gen_c1a9: codingStages }} />;
export const DashboardLaptop: Story = { name: 'Dashboard · Laptop', render: dashboard, parameters: laptop };
export const DashboardMobile: Story = { name: 'Dashboard · Mobile', render: dashboard, parameters: mobile };
export const DashboardDark: Story = { name: 'Dashboard · Dark', render: dashboard, parameters: laptop, globals: dark };

const source = 'Operating systems manage hardware and provide services to programs. A process is a program in execution…';
const generate = () => <GenerateScreen user={mockUser} sampleSource={source} />;
export const GenerateLaptop: Story = { name: 'Generate · Laptop', render: generate, parameters: laptop };
export const GenerateMobile: Story = { name: 'Generate · Mobile', render: generate, parameters: mobile };
export const GenerateCodingLaptop: Story = { name: 'Generate coding · Laptop', render: () => <GenerateScreen user={mockUser} initialMode="coding" sampleSource="We are hiring a backend engineer (Go, distributed systems)…" />, parameters: laptop };
export const GenerateCodingMobile: Story = { name: 'Generate coding · Mobile', render: () => <GenerateScreen user={mockUser} initialMode="coding" />, parameters: mobile };

const review = () => <ReviewScreen user={mockUser} messages={mockConversation} ready rounds={2} />;
export const ReviewLaptop: Story = { name: 'Clarify · Laptop', render: review, parameters: laptop };
export const ReviewMobile: Story = { name: 'Clarify · Mobile', render: review, parameters: mobile };

const progress = () => (
  <ProgressScreen user={mockUser} title="Photosynthesis" stages={textStages} progress={55} counts={{ approved: 4, reviewing: 1, generating: 2, rejected: 0, total: 8 }} approved={mockQuestions.slice(0, 2)} />
);
export const ProgressLaptop: Story = { name: 'Progress · Laptop', render: progress, parameters: laptop };
export const ProgressMobile: Story = { name: 'Progress · Mobile', render: progress, parameters: mobile };

const results = () => <ResultsScreen user={mockUser} title="Operating Systems" subtitle="10 questions · Medium · University mid-term exam" questions={mockQuestions} />;
export const ResultsLaptop: Story = { name: 'Results · Laptop', render: results, parameters: laptop };
export const ResultsMobile: Story = { name: 'Results · Mobile', render: results, parameters: mobile };
export const ResultsMobileDark: Story = { name: 'Results · Mobile dark', render: results, parameters: mobile, globals: dark };

const coding = () => (
  <CodingQuestionScreen
    user={mockUser}
    title="Count Pairs With Target Sum"
    difficulty="Medium"
    tags={['Arrays', 'Hashing']}
    statement={'Given an array of n integers and a target, count the pairs (i, j) with i < j whose values sum to the target.\n\nYour answer may exceed 32 bits.'}
    constraints={['1 ≤ n ≤ 10^5', '−10^9 ≤ nums[i], target ≤ 10^9']}
    inputFormat="First line: n and target. Second line: n integers."
    outputFormat="One integer: the number of pairs."
    starterCode={mockStarterCode}
    solutionCode={mockStarterCode}
    testCases={mockTestCases}
    judge={mockJudge}
  />
);
export const CodingQuestionLaptop: Story = { name: 'Coding question · Laptop', render: coding, parameters: laptop };
export const CodingQuestionMobile: Story = { name: 'Coding question · Mobile', render: coding, parameters: mobile };
export const CodingQuestionDark: Story = { name: 'Coding question · Dark', render: coding, parameters: laptop, globals: dark };

export const LoginLaptop: Story = { name: 'Sign in · Laptop', render: () => <AuthScreen mode="login" />, parameters: laptop };
export const LoginMobile: Story = { name: 'Sign in · Mobile', render: () => <AuthScreen mode="login" error="Wrong email or password." />, parameters: mobile };
export const RegisterLaptop: Story = { name: 'Sign up · Laptop', render: () => <AuthScreen mode="register" />, parameters: laptop };

// Autoplay off, so each capture shows the first "How it works" step.
const landing = () => <LandingScreen autoplay={false} />;
export const LandingLaptop: Story = { name: 'Landing · Laptop', render: landing, parameters: laptop };
export const LandingMobile: Story = { name: 'Landing · Mobile', render: landing, parameters: mobile };
export const LandingDark: Story = { name: 'Landing · Dark', render: landing, parameters: laptop, globals: dark };
export const LandingMobileDark: Story = { name: 'Landing · Mobile dark', render: landing, parameters: mobile, globals: dark };
