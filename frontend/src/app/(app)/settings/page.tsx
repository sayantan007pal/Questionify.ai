'use client';

import { useEffect, useState } from 'react';
import { useTheme } from 'next-themes';
import { LogOut } from 'lucide-react';
import { AppFrame, useLogout } from '@/components/AppFrame';
import { Button } from '@/design-system/components/Button';
import { Card, CardHeader } from '@/design-system/components/Card';
import { SegmentedControl } from '@/design-system/components/Choice';
import { PageBody, PageHeader } from '@/design-system/patterns/AppShell';
import { formatDate } from '@/lib/utils';
import { useAppSelector } from '@/store/hooks';

type ThemeChoice = 'light' | 'dark' | 'system';

export default function SettingsPage() {
  const user = useAppSelector((s) => s.auth.user);
  const { theme, setTheme } = useTheme();
  const onLogout = useLogout();
  // next-themes only knows the stored theme after mount.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const account: [string, string][] = [
    ['Name', user?.name ?? ''],
    ['Email', user?.email ?? ''],
    ...(user?.createdAt ? ([['Member since', formatDate(user.createdAt)]] as [string, string][]) : []),
  ];

  return (
    <AppFrame active="settings" mobileTitle="Settings" mobileBackHref="/dashboard">
      <PageBody width="narrow">
        <PageHeader title="Settings" description="Your account and how Questionify looks." />

        <Card padding="lg" as="section" className="flex flex-col gap-4">
          <CardHeader title="Account" />
          <dl className="flex flex-col divide-y divide-line-subtle text-sm">
            {account.map(([label, value]) => (
              <div key={label} className="flex flex-col gap-0.5 py-2.5 first:pt-0 last:pb-0 sm:flex-row sm:gap-4">
                <dt className="w-32 flex-none text-fg-muted">{label}</dt>
                <dd className="min-w-0 break-words text-fg">{value}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card padding="lg" as="section" className="flex flex-col gap-4">
          <CardHeader title="Appearance" description="System follows your device's light or dark setting." />
          {mounted && (
            <SegmentedControl<ThemeChoice>
              label="Theme"
              size="md"
              value={(theme as ThemeChoice) ?? 'system'}
              onChange={setTheme}
              options={[
                { value: 'light', label: 'Light' },
                { value: 'dark', label: 'Dark' },
                { value: 'system', label: 'System' },
              ]}
            />
          )}
        </Card>

        <Card padding="lg" as="section" className="flex flex-wrap items-center justify-between gap-4">
          <CardHeader title="Session" description="Sign out of Questionify on this device." />
          <Button variant="secondary" leftIcon={<LogOut className="h-4 w-4" />} onClick={onLogout}>
            Sign out
          </Button>
        </Card>
      </PageBody>
    </AppFrame>
  );
}
