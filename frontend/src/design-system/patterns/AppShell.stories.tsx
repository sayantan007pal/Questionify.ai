import type { Meta, StoryObj } from '@storybook/react';
import { Plus } from 'lucide-react';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { mockUser } from '../mocks';
import { AppShell, PageBody, PageHeader } from './AppShell';

const meta = {
  title: 'Patterns/App shell',
  component: AppShell,
  parameters: { layout: 'fullscreen' },
  args: {
    active: 'dashboard',
    user: mockUser,
    children: (
      <PageBody>
        <PageHeader title="Page title" description="A line under the title." actions={<Button leftIcon={<Plus className="h-4 w-4" />}>Primary action</Button>} />
        <Card padding="lg" className="h-64 text-sm text-fg-muted">Content</Card>
      </PageBody>
    ),
  },
} satisfies Meta<typeof AppShell>;
export default meta;
type Story = StoryObj<typeof meta>;

/** Sidebar from 1024px. */
export const Desktop: Story = { parameters: { viewport: { defaultViewport: 'laptop' } } };
/** Top bar, bottom tabs, and a drawer behind the menu button. */
export const Mobile: Story = { parameters: { viewport: { defaultViewport: 'mobile' } } };
/** A sub-page: back arrow and title in the top bar. */
export const MobileSubPage: Story = { args: { mobileTitle: 'Results', mobileBackHref: '/dashboard', hideBottomNav: true }, parameters: { viewport: { defaultViewport: 'mobile' } } };
export const Tablet: Story = { parameters: { viewport: { defaultViewport: 'tablet' } } };
export const DesktopDark: Story = { parameters: { viewport: { defaultViewport: 'laptop' } }, globals: { theme: 'dark' } };
