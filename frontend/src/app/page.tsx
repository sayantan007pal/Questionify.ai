import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function HomePage() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Navigation */}
      <nav className="container mx-auto flex items-center justify-between p-6">
        <div className="flex items-center space-x-2">
          <div className="h-8 w-8 rounded-lg bg-primary" />
          <span className="text-xl font-bold text-white">Questionify</span>
        </div>
        <div className="flex items-center space-x-4">
          <Link href="/login">
            <Button variant="ghost" className="text-white hover:text-white hover:bg-white/10">
              Login
            </Button>
          </Link>
          <Link href="/register">
            <Button className="bg-primary hover:bg-primary/90">Get Started</Button>
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="container mx-auto px-6 py-24 text-center">
        <h1 className="mb-6 text-5xl font-bold tracking-tight text-white md:text-7xl">
          AI-Powered
          <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
            {' '}
            Interview Platform
          </span>
        </h1>
        <p className="mx-auto mb-10 max-w-2xl text-xl text-slate-300">
          Transform your hiring process with Rubric-Based AI Evaluation. Get objective,
          consistent, and insightful candidate assessments in minutes.
        </p>
        <div className="flex flex-col items-center justify-center space-y-4 sm:flex-row sm:space-x-4 sm:space-y-0">
          <Link href="/register">
            <Button size="lg" className="h-12 px-8 text-lg">
              Start Free Trial
            </Button>
          </Link>
          <Link href="/demo">
            <Button
              size="lg"
              variant="outline"
              className="h-12 border-white/20 px-8 text-lg text-white hover:bg-white/10"
            >
              Watch Demo
            </Button>
          </Link>
        </div>
      </section>

      {/* Features Section */}
      <section className="container mx-auto px-6 py-24">
        <h2 className="mb-12 text-center text-3xl font-bold text-white">
          Why Choose Questionify?
        </h2>
        <div className="grid gap-8 md:grid-cols-3">
          <Card className="border-slate-700 bg-slate-800/50 backdrop-blur">
            <CardHeader>
              <div className="mb-4 h-12 w-12 rounded-lg bg-blue-500/20 p-3">
                <svg
                  className="h-full w-full text-blue-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <CardTitle className="text-white">Rubric-Based Evaluation</CardTitle>
              <CardDescription className="text-slate-400">
                Objective scoring with customizable rubrics for consistent candidate assessment.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="border-slate-700 bg-slate-800/50 backdrop-blur">
            <CardHeader>
              <div className="mb-4 h-12 w-12 rounded-lg bg-purple-500/20 p-3">
                <svg
                  className="h-full w-full text-purple-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 10V3L4 14h7v7l9-11h-7z"
                  />
                </svg>
              </div>
              <CardTitle className="text-white">AI-Powered Insights</CardTitle>
              <CardDescription className="text-slate-400">
                Get detailed feedback, strengths, and improvement areas automatically.
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="border-slate-700 bg-slate-800/50 backdrop-blur">
            <CardHeader>
              <div className="mb-4 h-12 w-12 rounded-lg bg-green-500/20 p-3">
                <svg
                  className="h-full w-full text-green-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <CardTitle className="text-white">Save Time</CardTitle>
              <CardDescription className="text-slate-400">
                Reduce interview evaluation time by 80% while improving quality.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800 py-12">
        <div className="container mx-auto px-6 text-center text-slate-400">
          <p>© 2024 Questionify. All rights reserved.</p>
        </div>
      </footer>
    </main>
  );
}
