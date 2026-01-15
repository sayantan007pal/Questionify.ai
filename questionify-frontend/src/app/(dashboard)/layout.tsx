import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Dashboard',
  description: 'Questionify Dashboard',
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background">
      {/* Sidebar placeholder */}
      <aside className="fixed left-0 top-0 z-40 h-screen w-64 border-r bg-card">
        <div className="flex h-16 items-center border-b px-6">
          <div className="flex items-center space-x-2">
            <div className="h-8 w-8 rounded-lg bg-primary" />
            <span className="text-lg font-bold">Questionify</span>
          </div>
        </div>
        <nav className="p-4">
          <ul className="space-y-2">
            <li>
              <a
                href="/dashboard"
                className="flex items-center rounded-lg px-4 py-2 text-sm font-medium hover:bg-accent"
              >
                Dashboard
              </a>
            </li>
            <li>
              <a
                href="/dashboard/interviews"
                className="flex items-center rounded-lg px-4 py-2 text-sm font-medium hover:bg-accent"
              >
                Interviews
              </a>
            </li>
            <li>
              <a
                href="/dashboard/questions"
                className="flex items-center rounded-lg px-4 py-2 text-sm font-medium hover:bg-accent"
              >
                Questions
              </a>
            </li>
            <li>
              <a
                href="/dashboard/evaluations"
                className="flex items-center rounded-lg px-4 py-2 text-sm font-medium hover:bg-accent"
              >
                Evaluations
              </a>
            </li>
          </ul>
        </nav>
      </aside>

      {/* Main content */}
      <main className="pl-64">
        {/* Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center border-b bg-background px-6">
          <div className="ml-auto flex items-center space-x-4">
            <div className="h-8 w-8 rounded-full bg-muted" />
          </div>
        </header>

        {/* Content */}
        <div className="p-6">{children}</div>
      </main>
    </div>
  );
}
