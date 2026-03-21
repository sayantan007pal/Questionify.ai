'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Code2,
  Sparkles,
  ArrowRight,
  Loader2,
  Building2,
  Briefcase,
  Award,
  Tags,
  Languages,
  GitBranch,
  Target,
  Hash,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { createCodingGeneration } from '@/store/slices/codingGenerationSlice';
import { checkAuth } from '@/store/slices/authSlice';
import toast from 'react-hot-toast';
import Link from 'next/link';
import { ExperienceLevel, CodingDifficulty } from '@/types';

const experienceLevels: { value: ExperienceLevel; label: string; description: string }[] = [
  { value: 'junior', label: 'Junior', description: '0-2 years' },
  { value: 'mid', label: 'Mid-Level', description: '2-5 years' },
  { value: 'senior', label: 'Senior', description: '5-8 years' },
  { value: 'lead', label: 'Lead/Staff', description: '8+ years' },
];

const difficultyLevels: { value: CodingDifficulty | 'auto'; label: string; description: string }[] = [
  { value: 'auto', label: 'Auto', description: 'AI determines based on role' },
  { value: 'Easy', label: 'Easy', description: 'Basic algorithms' },
  { value: 'Medium', label: 'Medium', description: 'Intermediate problem-solving' },
  { value: 'Hard', label: 'Hard', description: 'Advanced algorithms' },
];

const commonSkills = [
  'Arrays', 'Strings', 'Hash Tables', 'Linked Lists', 'Trees', 'Graphs',
  'Dynamic Programming', 'Sorting', 'Searching', 'Recursion', 'Backtracking',
  'Greedy', 'Two Pointers', 'Sliding Window', 'Binary Search', 'BFS', 'DFS',
];

const languages = [
  { value: 'python', label: 'Python' },
  { value: 'javascript', label: 'JavaScript' },
  { value: 'java', label: 'Java' },
  { value: 'cpp', label: 'C++' },
  { value: 'c', label: 'C' },
];

const commonDomains = [
  'Arrays & Strings',
  'Dynamic Programming',
  'Graphs & Trees',
  'Sorting & Searching',
  'Recursion & Backtracking',
  'Greedy Algorithms',
  'Hash Maps & Sets',
  'Two Pointers',
  'Sliding Window',
  'Binary Search',
];

export default function GenerateCodingPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { isAuthenticated, isLoading: authLoading } = useAppSelector((state) => state.auth);
  const { isLoading } = useAppSelector((state) => state.codingGeneration);

  const [jdText, setJdText] = useState('');
  const [companies, setCompanies] = useState<string[]>([]);
  const [companyInput, setCompanyInput] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>('mid');
  const [requiredSkills, setRequiredSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState('');
  const [preferredLanguages, setPreferredLanguages] = useState<string[]>(['python', 'javascript']);
  const [problemDomains, setProblemDomains] = useState<string[]>([]);
  const [difficultyLevel, setDifficultyLevel] = useState<CodingDifficulty | 'auto'>('auto');
  const [questionsCount, setQuestionsCount] = useState(5);

  useEffect(() => {
    dispatch(checkAuth());
  }, [dispatch]);

  const handleAddCompany = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && companyInput.trim()) {
      e.preventDefault();
      if (!companies.includes(companyInput.trim())) {
        setCompanies([...companies, companyInput.trim()]);
      }
      setCompanyInput('');
    }
  };

  const handleRemoveCompany = (company: string) => {
    setCompanies(companies.filter((c) => c !== company));
  };

  const handleAddSkill = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && skillInput.trim()) {
      e.preventDefault();
      if (!requiredSkills.includes(skillInput.trim())) {
        setRequiredSkills([...requiredSkills, skillInput.trim()]);
      }
      setSkillInput('');
    }
  };

  const handleRemoveSkill = (skill: string) => {
    setRequiredSkills(requiredSkills.filter((s) => s !== skill));
  };

  const handleToggleSkill = (skill: string) => {
    if (requiredSkills.includes(skill)) {
      setRequiredSkills(requiredSkills.filter((s) => s !== skill));
    } else {
      setRequiredSkills([...requiredSkills, skill]);
    }
  };

  const handleToggleLanguage = (lang: string) => {
    if (preferredLanguages.includes(lang)) {
      // Keep at least one language
      if (preferredLanguages.length > 1) {
        setPreferredLanguages(preferredLanguages.filter((l) => l !== lang));
      }
    } else {
      setPreferredLanguages([...preferredLanguages, lang]);
    }
  };

  const handleToggleDomain = (domain: string) => {
    if (problemDomains.includes(domain)) {
      setProblemDomains(problemDomains.filter((d) => d !== domain));
    } else {
      setProblemDomains([...problemDomains, domain]);
    }
  };

  const handleSubmit = async () => {
    if (!targetRole.trim()) {
      toast.error('Please enter a target role');
      return;
    }

    if (requiredSkills.length === 0) {
      toast.error('Please add at least one required skill');
      return;
    }

    if (!isAuthenticated) {
      toast.error('Please sign in to generate coding questions');
      router.push('/login');
      return;
    }

    try {
      // [TRACE] Log questionsCount at frontend level
      console.log('[TRACE] Frontend questionsCount:', questionsCount);
      
      const result = await dispatch(
        createCodingGeneration({
          jdText: jdText.trim() || undefined,
          jdRequirements: {
            companies,
            targetRole,
            experienceLevel,
            requiredSkills,
            preferredLanguages,
            problemDomains,
            difficultyLevel,
            questionsCount,
          },
        })
      ).unwrap();

      toast.success('Coding generation created! Redirecting...');
      router.push(`/generate-coding/${result.id}/progress`);
    } catch (error) {
      toast.error('Failed to create coding generation');
    }
  };

  return (
    <div className="min-h-screen bg-dark-50 dark:bg-dark-900">
      {/* Header */}
      <header className="border-b border-dark-200 dark:border-dark-700 bg-white dark:bg-dark-800">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-primary-500" />
              <span className="text-xl font-bold gradient-text">Questionify</span>
            </Link>
            <div className="flex items-center gap-4">
              <Link href="/generate" className="btn-ghost">Educational Questions</Link>
              {isAuthenticated ? (
                <Link href="/generations" className="btn-ghost">Dashboard</Link>
              ) : (
                <Link href="/login" className="btn-primary">Sign In</Link>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-5xl mx-auto"
        >
          {/* Page Header */}
          <div className="text-center mb-8">
            <div className="flex items-center justify-center gap-3 mb-4">
              <Code2 className="w-10 h-10 text-primary-500" />
              <h1 className="text-3xl font-bold">Generate Coding Questions</h1>
            </div>
            <p className="text-dark-500 dark:text-dark-400">
              Create algorithmic interview questions based on job requirements
            </p>
          </div>

          {/* JD Text (Optional) */}
          <div className="card p-6 mb-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 rounded-full bg-primary-500 text-white flex items-center justify-center text-sm font-bold">
                1
              </div>
              <h2 className="text-xl font-semibold">Job Description (Optional)</h2>
            </div>
            <p className="text-dark-500 dark:text-dark-400 mb-4">
              Paste the job description to extract requirements automatically, or fill the form below manually.
            </p>
            <textarea
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              placeholder="Paste job description here (optional)..."
              className="textarea min-h-[150px]"
            />
          </div>

          {/* JD Requirements Form */}
          <div className="card p-6 mb-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-8 h-8 rounded-full bg-primary-500 text-white flex items-center justify-center text-sm font-bold">
                2
              </div>
              <h2 className="text-xl font-semibold">Question Requirements</h2>
            </div>

            <div className="space-y-6">
              {/* Companies */}
              <div>
                <label className="label flex items-center gap-2">
                  <Building2 className="w-4 h-4" />
                  Target Companies
                  <span className="text-dark-400 font-normal ml-1">(optional)</span>
                </label>
                <input
                  type="text"
                  value={companyInput}
                  onChange={(e) => setCompanyInput(e.target.value)}
                  onKeyDown={handleAddCompany}
                  placeholder="e.g., Google, Amazon - Press Enter to add"
                  className="input"
                />
                {companies.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-3">
                    {companies.map((company) => (
                      <span
                        key={company}
                        className="inline-flex items-center gap-2 px-3 py-1 bg-primary-500/10 text-primary-600 dark:text-primary-400 rounded-lg text-sm"
                      >
                        {company}
                        <button
                          onClick={() => handleRemoveCompany(company)}
                          className="hover:text-primary-700 dark:hover:text-primary-300"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Target Role */}
              <div>
                <label className="label flex items-center gap-2">
                  <Briefcase className="w-4 h-4" />
                  Target Role
                  <span className="text-red-500 ml-1">*</span>
                </label>
                <input
                  type="text"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  placeholder="e.g., Software Engineer, Backend Developer"
                  className="input"
                  required
                />
              </div>

              {/* Experience Level */}
              <div>
                <label className="label flex items-center gap-2 mb-3">
                  <Award className="w-4 h-4" />
                  Experience Level
                  <span className="text-red-500 ml-1">*</span>
                </label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {experienceLevels.map((level) => (
                    <button
                      key={level.value}
                      onClick={() => setExperienceLevel(level.value)}
                      className={`p-4 rounded-xl border-2 transition-all text-left ${
                        experienceLevel === level.value
                          ? 'border-primary-500 bg-primary-500/10'
                          : 'border-dark-200 dark:border-dark-700 hover:border-primary-300'
                      }`}
                    >
                      <div className="font-medium">{level.label}</div>
                      <div className="text-xs text-dark-500 mt-1">{level.description}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Required Skills */}
              <div>
                <label className="label flex items-center gap-2">
                  <Tags className="w-4 h-4" />
                  Required Skills
                  <span className="text-red-500 ml-1">*</span>
                </label>
                <input
                  type="text"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={handleAddSkill}
                  placeholder="Type custom skill and press Enter"
                  className="input mb-3"
                />
                <div className="flex flex-wrap gap-2 mb-3">
                  {commonSkills.map((skill) => (
                    <button
                      key={skill}
                      onClick={() => handleToggleSkill(skill)}
                      className={`px-3 py-1 rounded-lg text-sm transition-all ${
                        requiredSkills.includes(skill)
                          ? 'bg-primary-500 text-white'
                          : 'bg-dark-100 dark:bg-dark-700 hover:bg-dark-200 dark:hover:bg-dark-600'
                      }`}
                    >
                      {skill}
                    </button>
                  ))}
                </div>
                {requiredSkills.filter((s) => !commonSkills.includes(s)).length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    <span className="text-sm text-dark-500">Custom:</span>
                    {requiredSkills
                      .filter((s) => !commonSkills.includes(s))
                      .map((skill) => (
                        <span
                          key={skill}
                          className="inline-flex items-center gap-2 px-3 py-1 bg-secondary-500/10 text-secondary-600 dark:text-secondary-400 rounded-lg text-sm"
                        >
                          {skill}
                          <button
                            onClick={() => handleRemoveSkill(skill)}
                            className="hover:text-secondary-700 dark:hover:text-secondary-300"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                  </div>
                )}
              </div>

              {/* Preferred Languages */}
              <div>
                <label className="label flex items-center gap-2 mb-3">
                  <Languages className="w-4 h-4" />
                  Preferred Languages
                  <span className="text-red-500 ml-1">*</span>
                </label>
                <div className="flex flex-wrap gap-3">
                  {languages.map((lang) => (
                    <button
                      key={lang.value}
                      onClick={() => handleToggleLanguage(lang.value)}
                      className={`px-4 py-2 rounded-lg border-2 transition-all ${
                        preferredLanguages.includes(lang.value)
                          ? 'border-primary-500 bg-primary-500/10 text-primary-600 dark:text-primary-400'
                          : 'border-dark-200 dark:border-dark-700 hover:border-primary-300'
                      }`}
                    >
                      {lang.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Problem Domains */}
              <div>
                <label className="label flex items-center gap-2 mb-3">
                  <GitBranch className="w-4 h-4" />
                  Problem Domains
                  <span className="text-dark-400 font-normal ml-1">(optional)</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {commonDomains.map((domain) => (
                    <button
                      key={domain}
                      onClick={() => handleToggleDomain(domain)}
                      className={`px-3 py-1 rounded-lg text-sm transition-all ${
                        problemDomains.includes(domain)
                          ? 'bg-secondary-500 text-white'
                          : 'bg-dark-100 dark:bg-dark-700 hover:bg-dark-200 dark:hover:bg-dark-600'
                      }`}
                    >
                      {domain}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                {/* Difficulty Level */}
                <div>
                  <label className="label flex items-center gap-2 mb-3">
                    <Target className="w-4 h-4" />
                    Difficulty Level
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {difficultyLevels.map((level) => (
                      <button
                        key={level.value}
                        onClick={() => setDifficultyLevel(level.value)}
                        className={`p-3 rounded-lg border-2 transition-all text-left ${
                          difficultyLevel === level.value
                            ? 'border-primary-500 bg-primary-500/10'
                            : 'border-dark-200 dark:border-dark-700 hover:border-primary-300'
                        }`}
                      >
                        <div className="font-medium text-sm">{level.label}</div>
                        <div className="text-xs text-dark-500 mt-1">{level.description}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Questions Count */}
                <div>
                  <label className="label flex items-center gap-2">
                    <Hash className="w-4 h-4" />
                    Number of Questions
                    <span className="text-red-500 ml-1">*</span>
                  </label>
                  <input
                    type="number"
                    value={questionsCount}
                    onChange={(e) =>
                      setQuestionsCount(Math.max(1, Math.min(15, parseInt(e.target.value) || 1)))
                    }
                    min={1}
                    max={15}
                    className="input"
                  />
                  <p className="text-sm text-dark-400 mt-2">Between 1 and 15 questions</p>
                </div>
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex justify-center">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleSubmit}
              disabled={isLoading || !targetRole.trim() || requiredSkills.length === 0}
              className="btn-primary btn-lg w-full md:w-auto min-w-[300px] disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Creating Generation...
                </>
              ) : (
                <>
                  Generate Coding Questions
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </motion.button>
          </div>

          {(!targetRole.trim() || requiredSkills.length === 0) && (
            <p className="text-center text-yellow-500 mt-4 text-sm">
              {!targetRole.trim() && 'Please enter a target role. '}
              {requiredSkills.length === 0 && 'Please add at least one required skill.'}
            </p>
          )}
        </motion.div>
      </main>
    </div>
  );
}
