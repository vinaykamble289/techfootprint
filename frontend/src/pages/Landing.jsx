import { Link } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { usePageTitle } from '../hooks/usePageTitle'
import {
  Code2, BarChart3, Brain, Trophy, Target, Users, ArrowRight,
  Zap, GitBranch, CheckCircle2, ChevronDown, Star, TrendingUp,
  Shield, Layers, Activity, BookOpen, Award, Building2,
  GraduationCap, LineChart, Cpu, Database, Network, Lock,
  Play, ExternalLink, Menu, X,
} from 'lucide-react'

/* ─── Utility ───────────────────────────────────────────── */
function cn(...cls) { return cls.filter(Boolean).join(' ') }

/* ─── Color token map — defined ONCE ────────────────────── */
const COLOR = {
  blue:    { bg: 'bg-blue-50 dark:bg-blue-900/20',    text: 'text-blue-600 dark:text-blue-400' },
  violet:  { bg: 'bg-violet-50 dark:bg-violet-900/20',text: 'text-violet-600 dark:text-violet-400' },
  emerald: { bg: 'bg-emerald-50 dark:bg-emerald-900/20',text:'text-emerald-600 dark:text-emerald-400' },
  amber:   { bg: 'bg-amber-50 dark:bg-amber-900/20',  text: 'text-amber-600 dark:text-amber-400' },
  rose:    { bg: 'bg-rose-50 dark:bg-rose-900/20',    text: 'text-rose-600 dark:text-rose-400' },
  teal:    { bg: 'bg-teal-50 dark:bg-teal-900/20',    text: 'text-teal-600 dark:text-teal-400' },
}

/* ─── Small reusables ───────────────────────────────────── */
function SectionLabel({ icon: Icon, children }) {
  return (
    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/8 border border-primary/20 text-primary text-xs font-semibold tracking-wide uppercase mb-4">
      {Icon && <Icon className="h-3 w-3" aria-hidden />}
      {children}
    </div>
  )
}

function FeatureCard({ icon: Icon, color, title, desc, compact = false }) {
  const c = COLOR[color] ?? COLOR.blue
  return (
    <div className={cn(
      'bg-card border border-border rounded-xl hover:shadow-sm transition-shadow',
      compact ? 'p-4' : 'p-6',
    )}>
      <div className={cn('h-10 w-10 rounded-xl flex items-center justify-center mb-3', c.bg)}>
        <Icon className={cn('h-5 w-5', c.text)} aria-hidden />
      </div>
      <h3 className={cn('font-semibold mb-1.5', compact ? 'text-sm' : 'text-base')}>{title}</h3>
      <p className={cn('text-muted-foreground leading-relaxed', compact ? 'text-xs' : 'text-sm')}>{desc}</p>
    </div>
  )
}

function FAQItem({ q, a }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border border-border rounded-xl overflow-hidden">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-secondary/40 transition-colors"
        aria-expanded={open}
      >
        <span className="text-sm font-semibold pr-4">{q}</span>
        <ChevronDown
          className={cn('h-4 w-4 text-muted-foreground shrink-0 transition-transform duration-200', open && 'rotate-180')}
          aria-hidden
        />
      </button>
      {open && (
        <div className="px-5 pb-5 pt-3 text-sm text-muted-foreground leading-relaxed border-t border-border bg-secondary/20 animate-fade-in">
          {a}
        </div>
      )}
    </div>
  )
}

/* ─── Dashboard preview mock ───────────────────────────── */
function DashboardMock() {
  const bars = [65, 80, 45, 90, 70, 55, 85, 60, 75, 95, 50, 88]
  return (
    <div className="w-full bg-card border border-border rounded-2xl shadow-lg overflow-hidden">
      {/* Browser chrome */}
      <div className="flex items-center gap-1.5 px-4 py-2.5 border-b border-border bg-secondary/40">
        <div className="h-2.5 w-2.5 rounded-full bg-rose-400" />
        <div className="h-2.5 w-2.5 rounded-full bg-amber-400" />
        <div className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
        <span className="ml-3 text-[10px] text-muted-foreground font-mono">techfootprint.app/dashboard</span>
      </div>

      <div className="p-4 space-y-3">
        {/* KPIs */}
        <div className="grid grid-cols-4 gap-2">
          {[
            { label: 'Solved',   val: '847',  accent: 'text-blue-600 dark:text-blue-400' },
            { label: 'Streak',   val: '23d',  accent: 'text-amber-600 dark:text-amber-400' },
            { label: 'CF Rating',val: '1842', accent: 'text-emerald-600 dark:text-emerald-400' },
            { label: 'AI Score', val: '94%',  accent: 'text-violet-600 dark:text-violet-400' },
          ].map((k) => (
            <div key={k.label} className="bg-secondary/50 rounded-lg p-2.5">
              <p className="text-[9px] text-muted-foreground mb-0.5">{k.label}</p>
              <p className={cn('text-sm font-bold tabular-nums', k.accent)}>{k.val}</p>
            </div>
          ))}
        </div>

        {/* Chart + suggestions row */}
        <div className="grid grid-cols-3 gap-2">
          <div className="col-span-2 bg-secondary/30 rounded-xl p-3">
            <p className="text-[9px] text-muted-foreground mb-2 font-medium">Submissions this year</p>
            <div className="flex items-end gap-0.5 h-14">
              {bars.map((h, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-t-[2px] bg-primary/60"
                  style={{ height: `${h}%` }}
                />
              ))}
            </div>
            <div className="flex justify-between mt-1">
              {['J','F','M','A','M','J','J','A','S','O','N','D'].map((m) => (
                <span key={m} className="text-[7px] text-muted-foreground">{m}</span>
              ))}
            </div>
          </div>
          <div className="bg-secondary/30 rounded-xl p-3 space-y-2">
            <p className="text-[9px] text-muted-foreground font-medium flex items-center gap-1">
              <Brain className="h-2.5 w-2.5 text-violet-500" aria-hidden /> AI Picks
            </p>
            {['Two Sum II', 'Binary Search', 'Sliding Window'].map((p, i) => (
              <div key={p} className="flex items-center gap-1.5">
                <div className={cn('h-1.5 w-1.5 rounded-full shrink-0',
                  ['bg-emerald-400','bg-amber-400','bg-rose-400'][i]
                )} />
                <span className="text-[9px] text-foreground truncate">{p}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Heatmap */}
        <div className="bg-secondary/30 rounded-xl p-3">
          <p className="text-[9px] text-muted-foreground mb-2 font-medium">Activity</p>
          <div className="space-y-0.5">
            {[0.4, 0.7, 0.9, 0.5, 0.8].map((opacity, row) => (
              <div key={row} className="flex gap-0.5">
                {Array.from({ length: 26 }, (_, i) => (
                  <div
                    key={i}
                    className="h-2.5 w-2.5 rounded-[2px]"
                    style={{
                      background: `hsl(221 83% 53% / ${
                        opacity * (0.2 + (Math.sin(i * 0.7 + row) * 0.5 + 0.5) * 0.8)
                      })`,
                    }}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ─── Static data ───────────────────────────────────────── */
const NAV_LINKS = [
  { label: 'For Students',    href: '#students' },
  { label: 'For Institutions',href: '#institutions' },
  { label: 'AI Engine',       href: '#ai' },
  { label: 'How It Works',    href: '#how' },
]

const STATS = [
  { value: '10+',    label: 'Platforms',         sub: 'LeetCode, CF, GFG…'  },
  { value: '3,400+', label: 'Problems Indexed',  sub: 'Across 40+ topics'   },
  { value: '99.2%',  label: 'AI Cluster Purity', sub: 'Benchmark metric'    },
  { value: '2,155',  label: 'Recs / sec',         sub: 'Batch-100 CPU'       },
]

const STUDENT_FEATURES = [
  { icon: Code2,     color: 'blue',    title: 'Unified Dashboard',      desc: 'All your coding profiles — LeetCode, Codeforces, CodeChef, GitHub — in one clean view.' },
  { icon: Brain,     color: 'violet',  title: 'AI Suggestions',         desc: 'A Transformer-based deep learning model recommends the next best problem for your skill trajectory.' },
  { icon: BarChart3, color: 'emerald', title: 'Progress Analytics',     desc: 'Topic mastery, difficulty curves, submission heatmaps, and rating trends over time.' },
  { icon: Trophy,    color: 'amber',   title: 'Contest Tracking',        desc: 'Monitor contest ratings, rank history, and performance across all competitive platforms.' },
  { icon: Target,    color: 'rose',    title: 'Streak & Goal Tracking',  desc: 'Set daily goals, maintain streaks, and get nudges when you\'re about to break your chain.' },
  { icon: Users,     color: 'teal',    title: 'Public Portfolio',        desc: 'One shareable link that showcases your entire coding journey to recruiters.' },
]

const INSTITUTION_FEATURES = [
  { icon: Building2,     color: 'blue',    title: 'College-Wide Analytics',  desc: 'Aggregate student performance across departments, batches, and platforms in one BI dashboard.' },
  { icon: GraduationCap, color: 'violet',  title: 'Faculty Oversight',       desc: 'Faculty can monitor assigned students, track progress, and send targeted mentoring nudges.' },
  { icon: LineChart,     color: 'emerald', title: 'Placement Readiness',     desc: 'Identify placement-ready students and those needing intervention with automated skill scoring.' },
  { icon: Shield,        color: 'amber',   title: 'Role-Based Access',       desc: 'Super admin → management → faculty → student — fine-grained permission controls.' },
  { icon: Activity,      color: 'rose',    title: 'Real-Time Activity',      desc: 'Live feed of student submissions, contest participations, and milestone achievements.' },
  { icon: Award,         color: 'teal',    title: 'Leaderboards',            desc: 'Department and college-wide scoreboards that motivate healthy competition.' },
]

const AI_SPECS = [
  { icon: Cpu,      label: 'Problem Encoder',  detail: '3-layer Transformer · 4 heads · 128-dim · 955K params' },
  { icon: Network,  label: 'User Encoder',      detail: 'Gated fusion · Sequential + Skill MLP · 64-dim output' },
  { icon: Database, label: 'Training Data',     detail: '3,433 LeetCode problems · InfoNCE contrastive pre-training' },
  { icon: Layers,   label: 'Multi-Task Heads',  detail: 'Solve probability · Helpfulness · Difficulty match' },
  { icon: Zap,      label: 'Inference Speed',   detail: '2,155 problems/sec · 46ms batch-100 CPU latency' },
  { icon: Lock,     label: 'Model Size',        detail: '1.6M parameters · 6.1 MB FP32 · INT8 quantizable' },
]

const HOW_STEPS = [
  { n: '01', icon: GitBranch, title: 'Connect Your Profiles',  desc: 'Link your LeetCode, Codeforces, GitHub and other accounts. We pull your history automatically.' },
  { n: '02', icon: Brain,     title: 'We Analyse Everything',  desc: 'Our AI builds a 64-dim skill embedding from your solve history, topic distribution, and difficulty curve.' },
  { n: '03', icon: Zap,       title: 'Get Smart Suggestions',  desc: 'The recommender ranks thousands of problems and surfaces the ones that will grow your skills fastest.' },
  { n: '04', icon: TrendingUp,title: 'Track & Share Progress', desc: 'Watch your analytics evolve in real time. Share your public portfolio with recruiters or your college.' },
]

const TESTIMONIALS = [
  { name: 'Arjun Mehta',    role: 'Final Year CSE · VJTI Mumbai',       text: 'I went from 1400 to 1850 on Codeforces in 3 months. The AI suggestions always hit the right difficulty sweet spot.', rating: 5 },
  { name: 'Dr. Priya Nair', role: 'HOD Computer Science · BITS Pilani', text: 'The faculty dashboard gives a real-time view of every student\'s progress. Placement prep has never been this data-driven.', rating: 5 },
  { name: 'Sneha Kulkarni', role: 'SDE Intern · Google',                text: 'My TechFootPrint portfolio was literally on my resume. The recruiter said it was the most impressive profile they had seen.', rating: 5 },
]

const PLATFORMS = ['LeetCode', 'Codeforces', 'CodeChef', 'GitHub', 'HackerRank', 'GeeksForGeeks']

const FAQ = [
  { q: 'Is TechFootPrint free for students?',          a: 'Yes. Individual student accounts are completely free. Institutional plans include advanced analytics and faculty oversight tools.' },
  { q: 'How does the AI recommendation work?',         a: 'A Transformer-based encoder converts each problem into a 64-dim embedding. A dual-mode user encoder models your skill profile. A multi-task recommender then ranks problems by predicted solve probability, helpfulness, and difficulty fit.' },
  { q: 'Which platforms are supported?',               a: 'LeetCode, Codeforces, CodeChef, GitHub, HackerRank, and GeeksForGeeks — with more being added regularly.' },
  { q: 'Can my college use this for placement prep?',  a: 'Absolutely. The institutional tier includes a BI dashboard for management, faculty oversight tools, leaderboards, and placement-readiness scoring.' },
  { q: 'Is my data private?',                          a: 'All data is encrypted in transit and at rest. Platform credentials are never stored — we only pull public submission data via official APIs.' },
]

/* ─── Main component ──────────────────────────────────── */
export default function Landing() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled]     = useState(false)
  usePageTitle(null) // uses base title

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 24)
    window.addEventListener('scroll', handler, { passive: true })
    return () => window.removeEventListener('scroll', handler)
  }, [])

  function scrollTo(id) {
    setMobileOpen(false)
    document.querySelector(id)?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">

      {/* ─── NAVBAR ────────────────────────────────────────── */}
      <header
        role="banner"
        className={cn(
          'fixed top-0 inset-x-0 z-50 transition-all duration-300',
          scrolled
            ? 'bg-card/95 backdrop-blur-md border-b border-border shadow-xs'
            : 'bg-transparent',
        )}
      >
        <nav
          className="max-w-7xl mx-auto px-4 sm:px-6 h-15 flex items-center justify-between"
          aria-label="Main"
        >
          {/* Logo */}
          <Link
            to="/"
            className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg"
            aria-label="TechFootPrint homepage"
          >
            <div className="h-7 w-7 rounded-lg bg-primary flex items-center justify-center shadow-xs">
              <Code2 className="h-3.5 w-3.5 text-white" aria-hidden />
            </div>
            <span className="text-sm font-bold tracking-tight">TechFootPrint</span>
          </Link>

          {/* Desktop links */}
          <div className="hidden md:flex items-center gap-0.5" role="list">
            {NAV_LINKS.map((l) => (
              <button
                key={l.label}
                onClick={() => scrollTo(l.href)}
                className="px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground rounded-lg hover:bg-secondary/60 transition-colors"
              >
                {l.label}
              </button>
            ))}
          </div>

          {/* Desktop CTA */}
          <div className="hidden md:flex items-center gap-2">
            <Link
              to="/login"
              className="px-4 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors rounded-lg hover:bg-secondary/60"
            >
              Sign In
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-white text-sm font-semibold hover:bg-primary/90 transition-colors shadow-xs hover:shadow-sm"
            >
              Get Started <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </div>

          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileOpen((o) => !o)}
            className="md:hidden p-2 rounded-lg hover:bg-secondary text-foreground"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen
              ? <X className="h-5 w-5" aria-hidden />
              : <Menu className="h-5 w-5" aria-hidden />
            }
          </button>
        </nav>

        {/* Mobile drawer */}
        {mobileOpen && (
          <div className="md:hidden bg-card border-b border-border px-4 pb-5 pt-2 space-y-1 animate-fade-in">
            {NAV_LINKS.map((l) => (
              <button
                key={l.label}
                onClick={() => scrollTo(l.href)}
                className="block w-full text-left px-3 py-2.5 text-sm rounded-lg hover:bg-secondary transition-colors"
              >
                {l.label}
              </button>
            ))}
            <div className="pt-3 flex flex-col gap-2">
              <Link to="/login" onClick={() => setMobileOpen(false)}>
                <button className="w-full py-2.5 text-sm font-medium border border-border rounded-lg hover:bg-secondary transition-colors">
                  Sign In
                </button>
              </Link>
              <Link to="/login" onClick={() => setMobileOpen(false)}>
                <button className="w-full py-2.5 text-sm font-semibold bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors">
                  Get Started
                </button>
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* ─── HERO ──────────────────────────────────────────── */}
      <section className="relative pt-32 pb-24">
        {/*
          Deliberate, minimal background texture — not a blob.
          A subtle radial gradient on the background color.
        */}
        <div
          className="absolute inset-0 pointer-events-none"
          aria-hidden
          style={{
            background:
              'radial-gradient(ellipse 80% 50% at 50% -10%, hsl(var(--primary)/0.07) 0%, transparent 100%)',
          }}
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid lg:grid-cols-[1fr_1.1fr] gap-12 lg:gap-16 items-center">
            {/* Copy */}
            <div className="space-y-7">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/8 border border-primary/20 text-primary text-xs font-semibold">
                <Zap className="h-3 w-3" aria-hidden />
                Transformer-Based AI · Built for Competitive Programmers
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.25rem] font-bold tracking-tight leading-[1.1] text-balance">
                Leave Your{' '}
                <span className="text-primary">Tech</span>
                <span> FootPrint</span>
              </h1>

              <p className="text-lg text-muted-foreground leading-relaxed max-w-lg text-pretty">
                The all-in-one platform that unifies your coding profiles, tracks your growth with deep analytics, and uses AI to recommend exactly what to practice next.
              </p>

              {/* Value props */}
              <ul className="space-y-2.5" aria-label="Key benefits">
                {[
                  'Connect 10+ platforms in under 2 minutes',
                  'AI recommends problems with 75% ranking accuracy',
                  'Used by students, faculty and placement cells',
                ].map((t) => (
                  <li key={t} className="flex items-center gap-2.5 text-sm text-muted-foreground">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" aria-hidden />
                    {t}
                  </li>
                ))}
              </ul>

              {/* CTAs */}
              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <Link to="/login">
                  <button className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-primary text-white font-semibold text-sm hover:bg-primary/90 transition-all shadow-md hover:shadow-lg hover:-translate-y-px active:translate-y-0">
                    Start for Free <ArrowRight className="h-4 w-4" aria-hidden />
                  </button>
                </Link>
                <button
                  onClick={() => scrollTo('#how')}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl border border-border bg-card text-sm font-semibold hover:bg-secondary transition-all hover:-translate-y-px active:translate-y-0"
                >
                  <Play className="h-4 w-4 text-primary" aria-hidden />
                  See How It Works
                </button>
              </div>

              {/* Platform pill list */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-xs text-muted-foreground mr-1">Works with:</span>
                {PLATFORMS.map((p) => (
                  <span key={p} className="text-xs font-medium px-2 py-0.5 rounded-md bg-secondary text-secondary-foreground">
                    {p}
                  </span>
                ))}
              </div>
            </div>

            {/* Dashboard preview */}
            <div className="relative">
              <DashboardMock />

              {/* Floating context badges — subtle, no bounce */}
              <div className="absolute -left-5 top-1/4 hidden lg:block">
                <div className="bg-card border border-border rounded-xl px-3 py-2 shadow-md flex items-center gap-2">
                  <div className={cn('h-7 w-7 rounded-lg flex items-center justify-center', COLOR.emerald.bg)}>
                    <TrendingUp className={cn('h-3.5 w-3.5', COLOR.emerald.text)} aria-hidden />
                  </div>
                  <div>
                    <p className="text-xs font-bold">+58 Rating</p>
                    <p className="text-[10px] text-muted-foreground">This month</p>
                  </div>
                </div>
              </div>
              <div className="absolute -right-3 bottom-1/3 hidden lg:block">
                <div className="bg-card border border-border rounded-xl px-3 py-2 shadow-md flex items-center gap-2">
                  <div className={cn('h-7 w-7 rounded-lg flex items-center justify-center', COLOR.violet.bg)}>
                    <Brain className={cn('h-3.5 w-3.5', COLOR.violet.text)} aria-hidden />
                  </div>
                  <div>
                    <p className="text-xs font-bold">AI Suggestion</p>
                    <p className="text-[10px] text-muted-foreground">Sliding Window</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── STATS BAND ────────────────────────────────────── */}
      <section className="border-y border-border bg-secondary/30 py-10" aria-label="Product statistics">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <dl className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            {STATS.map((s) => (
              <div key={s.label}>
                <dd className="text-3xl font-bold text-primary tabular-nums">{s.value}</dd>
                <dt className="text-sm font-semibold mt-0.5">{s.label}</dt>
                <p className="text-xs text-muted-foreground mt-0.5">{s.sub}</p>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ─── FOR STUDENTS ──────────────────────────────────── */}
      <section id="students" className="py-24 max-w-7xl mx-auto px-4 sm:px-6" aria-labelledby="students-heading">
        <div className="text-center mb-14">
          <SectionLabel icon={GraduationCap}>For Students</SectionLabel>
          <h2 id="students-heading" className="text-3xl sm:text-4xl font-bold mb-4 text-balance">
            Everything you need to go from <span className="text-primary">beginner to hired</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto text-pretty">
            Stop juggling five browser tabs. TechFootPrint pulls everything together so you can focus on what matters — getting better.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {STUDENT_FEATURES.map((f) => (
            <FeatureCard key={f.title} {...f} />
          ))}
        </div>

        {/* Journey visual */}
        <div className="mt-16 bg-secondary/30 border border-border rounded-2xl p-8">
          <p className="text-center text-xs font-semibold text-muted-foreground mb-8 uppercase tracking-wider">
            Your journey on TechFootPrint
          </p>
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            {[
              { icon: GitBranch, label: 'Connect',  sub: 'Link your profiles',    color: 'blue'    },
              { icon: Brain,     label: 'Analyse',  sub: 'AI builds your model',  color: 'violet'  },
              { icon: Target,    label: 'Practice', sub: 'Smart problem picks',   color: 'emerald' },
              { icon: Trophy,    label: 'Compete',  sub: 'Track contest ratings', color: 'amber'   },
              { icon: Award,     label: 'Showcase', sub: 'Share your portfolio',  color: 'rose'    },
            ].map((step, i, arr) => (
              <div key={step.label} className="flex items-center gap-4">
                <div className="flex flex-col items-center gap-2">
                  <div className={cn('h-11 w-11 rounded-xl flex items-center justify-center', COLOR[step.color].bg)}>
                    <step.icon className={cn('h-5 w-5', COLOR[step.color].text)} aria-hidden />
                  </div>
                  <p className="text-sm font-semibold">{step.label}</p>
                  <p className="text-xs text-muted-foreground text-center">{step.sub}</p>
                </div>
                {i < arr.length - 1 && (
                  <ArrowRight className="h-4 w-4 text-muted-foreground/40 shrink-0 hidden md:block" aria-hidden />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── FOR INSTITUTIONS ──────────────────────────────── */}
      <section id="institutions" className="py-24 bg-secondary/20 border-y border-border" aria-labelledby="institutions-heading">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid lg:grid-cols-2 gap-16 items-start">
            {/* Left */}
            <div className="space-y-6">
              <SectionLabel icon={Building2}>For Institutions</SectionLabel>
              <h2 id="institutions-heading" className="text-3xl sm:text-4xl font-bold leading-tight text-balance">
                Give your placement cell a <span className="text-primary">data superpower</span>
              </h2>
              <p className="text-muted-foreground leading-relaxed text-pretty">
                TechFootPrint's institutional tier gives colleges a real-time BI dashboard over every student's coding activity — across all platforms, all batches, all departments.
              </p>
              <ul className="space-y-3" aria-label="Institution benefits">
                {[
                  { icon: LineChart,  text: 'Track placement readiness scores for every student' },
                  { icon: Users,      text: 'Faculty can mentor assigned students with live data' },
                  { icon: Shield,     text: 'Role-based access: admin → management → faculty → student' },
                  { icon: Activity,   text: 'Real-time activity feed and automated milestone alerts' },
                ].map((item) => (
                  <li key={item.text} className="flex items-start gap-3">
                    <div className="h-8 w-8 rounded-lg bg-primary/8 flex items-center justify-center shrink-0 mt-0.5">
                      <item.icon className="h-4 w-4 text-primary" aria-hidden />
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed">{item.text}</p>
                  </li>
                ))}
              </ul>
            </div>

            {/* Right — feature grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {INSTITUTION_FEATURES.map((f) => (
                <FeatureCard key={f.title} {...f} compact />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─── AI ENGINE ─────────────────────────────────────── */}
      <section id="ai" className="py-24 max-w-7xl mx-auto px-4 sm:px-6" aria-labelledby="ai-heading">
        <div className="text-center mb-14">
          <SectionLabel icon={Cpu}>The AI Engine</SectionLabel>
          <h2 id="ai-heading" className="text-3xl sm:text-4xl font-bold mb-4 text-balance">
            Not a filter. A <span className="text-primary">deep learning recommender</span>.
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto text-pretty">
            Built from scratch in PyTorch — a three-component pipeline that understands both problems and people.
          </p>
        </div>

        {/* Architecture diagram */}
        <div className="bg-card border border-border rounded-2xl p-6 sm:p-8 mb-8">
          <div className="flex flex-col lg:flex-row items-stretch gap-4">
            {/* Problem encoder */}
            <div className="flex-1 bg-blue-500/5 border border-blue-500/20 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <div className={cn('h-7 w-7 rounded-lg flex items-center justify-center', COLOR.blue.bg)}>
                  <BookOpen className={cn('h-4 w-4', COLOR.blue.text)} aria-hidden />
                </div>
                <span className={cn('text-sm font-bold', COLOR.blue.text)}>Problem Encoder</span>
              </div>
              <ul className="space-y-1.5 text-xs text-muted-foreground font-mono">
                <li>• 3-layer Transformer</li>
                <li>• 4 attention heads</li>
                <li>• d_model = 128</li>
                <li>• [CLS] token → 64-dim</li>
                <li>• InfoNCE contrastive loss</li>
                <li className={cn('pt-1 font-semibold', COLOR.blue.text)}>955,840 params</li>
              </ul>
            </div>

            <div className="flex items-center justify-center text-muted-foreground/40" aria-hidden>
              <ArrowRight className="h-5 w-5 rotate-90 lg:rotate-0" />
            </div>

            {/* User encoder */}
            <div className="flex-1 bg-violet-500/5 border border-violet-500/20 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <div className={cn('h-7 w-7 rounded-lg flex items-center justify-center', COLOR.violet.bg)}>
                  <Users className={cn('h-4 w-4', COLOR.violet.text)} aria-hidden />
                </div>
                <span className={cn('text-sm font-bold', COLOR.violet.text)}>User Encoder</span>
              </div>
              <ul className="space-y-1.5 text-xs text-muted-foreground font-mono">
                <li>• Sequential Transformer (2L)</li>
                <li>• Skill Profile MLP (44-dim)</li>
                <li>• Gated fusion σ(W[e_seq; e_skill])</li>
                <li>• L2-normalised 64-dim output</li>
                <li>• Learnable [USER] token</li>
                <li className={cn('pt-1 font-semibold', COLOR.violet.text)}>132,800 params</li>
              </ul>
            </div>

            <div className="flex items-center justify-center text-muted-foreground/40" aria-hidden>
              <ArrowRight className="h-5 w-5 rotate-90 lg:rotate-0" />
            </div>

            {/* Recommender */}
            <div className="flex-1 bg-emerald-500/5 border border-emerald-500/20 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <div className={cn('h-7 w-7 rounded-lg flex items-center justify-center', COLOR.emerald.bg)}>
                  <Brain className={cn('h-4 w-4', COLOR.emerald.text)} aria-hidden />
                </div>
                <span className={cn('text-sm font-bold', COLOR.emerald.text)}>Multi-Task Recommender</span>
              </div>
              <ul className="space-y-1.5 text-xs text-muted-foreground font-mono">
                <li>• 257-dim interaction vector</li>
                <li>• 3 residual MLP blocks (256-dim)</li>
                <li>• Head 1: solve probability</li>
                <li>• Head 2: helpfulness score</li>
                <li>• Head 3: difficulty match (3-class)</li>
                <li className={cn('pt-1 font-semibold', COLOR.emerald.text)}>511,749 params</li>
              </ul>
            </div>
          </div>

          {/* Metrics */}
          <dl className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 pt-6 border-t border-border">
            {[
              { label: 'Cluster Purity', val: '99.22%', color: 'text-emerald-600 dark:text-emerald-400' },
              { label: 'NDCG@10',        val: '75.48%', color: 'text-blue-600 dark:text-blue-400' },
              { label: 'MRR',            val: '89.66%', color: 'text-violet-600 dark:text-violet-400' },
              { label: 'Throughput',     val: '2,155/s', color: 'text-amber-600 dark:text-amber-400' },
            ].map((m) => (
              <div key={m.label} className="text-center">
                <dd className={cn('text-xl font-bold tabular-nums', m.color)}>{m.val}</dd>
                <dt className="text-xs text-muted-foreground mt-0.5">{m.label}</dt>
              </div>
            ))}
          </dl>
        </div>

        {/* Spec pills */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {AI_SPECS.map((s) => (
            <div key={s.label} className="flex items-start gap-3 bg-secondary/40 border border-border rounded-xl p-4">
              <div className="h-8 w-8 rounded-lg bg-primary/8 flex items-center justify-center shrink-0">
                <s.icon className="h-4 w-4 text-primary" aria-hidden />
              </div>
              <div>
                <p className="text-sm font-semibold">{s.label}</p>
                <p className="text-xs text-muted-foreground font-mono mt-0.5 leading-relaxed">{s.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ─── HOW IT WORKS ──────────────────────────────────── */}
      <section id="how" className="py-24 bg-secondary/20 border-y border-border" aria-labelledby="how-heading">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-14">
            <SectionLabel icon={Play}>How It Works</SectionLabel>
            <h2 id="how-heading" className="text-3xl sm:text-4xl font-bold mb-4 text-balance">
              Up and running in minutes
            </h2>
            <p className="text-lg text-muted-foreground max-w-xl mx-auto text-pretty">
              No complex setup. Connect your profiles and the platform does the rest.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
            {HOW_STEPS.map((step, i) => (
              <div key={step.n} className="bg-card border border-border rounded-2xl p-6 hover:-translate-y-0.5 transition-transform duration-150">
                <div className="flex items-center gap-3 mb-4">
                  <span className="text-3xl font-black text-primary/15 leading-none tabular-nums">{step.n}</span>
                  <div className="h-9 w-9 rounded-xl bg-primary/8 flex items-center justify-center">
                    <step.icon className="h-5 w-5 text-primary" aria-hidden />
                  </div>
                </div>
                <h3 className="font-semibold mb-2">{step.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── TESTIMONIALS ──────────────────────────────────── */}
      <section className="py-24 max-w-7xl mx-auto px-4 sm:px-6" aria-labelledby="testimonials-heading">
        <div className="text-center mb-14">
          <SectionLabel icon={Star}>Testimonials</SectionLabel>
          <h2 id="testimonials-heading" className="text-3xl sm:text-4xl font-bold mb-4 text-balance">
            Loved by students and educators
          </h2>
          <p className="text-lg text-muted-foreground max-w-xl mx-auto text-pretty">
            From first-year students to placement heads.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-5">
          {TESTIMONIALS.map((t) => (
            <figure key={t.name} className="bg-card border border-border rounded-2xl p-6 flex flex-col gap-4">
              <div className="flex gap-0.5" aria-label={`${t.rating} stars`}>
                {Array.from({ length: t.rating }).map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-amber-400 text-amber-400" aria-hidden />
                ))}
              </div>
              <blockquote className="text-sm text-muted-foreground leading-relaxed flex-1">
                "{t.text}"
              </blockquote>
              <figcaption className="flex items-center gap-3 pt-3 border-t border-border">
                <div className="h-8 w-8 rounded-full bg-primary/8 flex items-center justify-center text-primary font-bold text-xs shrink-0" aria-hidden>
                  {t.name[0]}
                </div>
                <div>
                  <p className="text-sm font-semibold">{t.name}</p>
                  <p className="text-xs text-muted-foreground">{t.role}</p>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* ─── COMPARISON ────────────────────────────────────── */}
      <section className="py-24 bg-secondary/20 border-y border-border" aria-labelledby="comparison-heading">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-12">
            <SectionLabel icon={Layers}>Why TechFootPrint</SectionLabel>
            <h2 id="comparison-heading" className="text-3xl sm:text-4xl font-bold mb-4 text-balance">
              More than a profile aggregator
            </h2>
          </div>

          <div className="bg-card border border-border rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-secondary/40">
                  <th className="text-left px-5 py-3.5 font-semibold text-muted-foreground text-xs uppercase tracking-wider">Feature</th>
                  <th className="px-5 py-3.5 font-semibold text-primary text-center text-xs uppercase tracking-wider">TechFootPrint</th>
                  <th className="px-5 py-3.5 font-semibold text-muted-foreground text-center text-xs uppercase tracking-wider hidden sm:table-cell">Manual</th>
                  <th className="px-5 py-3.5 font-semibold text-muted-foreground text-center text-xs uppercase tracking-wider hidden sm:table-cell">Others</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ['Multi-platform aggregation',    true,  false, 'partial'],
                  ['AI problem recommendations',    true,  false, false    ],
                  ['Transformer-based DL model',    true,  false, false    ],
                  ['Faculty & institutional tools', true,  false, false    ],
                  ['Public portfolio link',         true,  false, 'partial'],
                  ['Placement readiness scoring',   true,  false, false    ],
                  ['Free for students',             true,  true,  'partial'],
                ].map(([feat, us, manual, other]) => {
                  const icon = (v) => {
                    if (v === true)    return <CheckCircle2 className="h-4 w-4 text-emerald-500 mx-auto" aria-label="Yes" />
                    if (v === false)   return <X className="h-4 w-4 text-muted-foreground/35 mx-auto" aria-label="No" />
                    return <span className="text-xs text-amber-600 dark:text-amber-400 font-medium block text-center">Partial</span>
                  }
                  return (
                    <tr key={feat} className="border-b border-border last:border-0 hover:bg-secondary/20">
                      <td className="px-5 py-3.5 font-medium text-sm">{feat}</td>
                      <td className="px-5 py-3.5 bg-primary/[0.025]">{icon(us)}</td>
                      <td className="px-5 py-3.5 hidden sm:table-cell">{icon(manual)}</td>
                      <td className="px-5 py-3.5 hidden sm:table-cell">{icon(other)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ─── FAQ ───────────────────────────────────────────── */}
      <section className="py-24 max-w-3xl mx-auto px-4 sm:px-6" aria-labelledby="faq-heading">
        <div className="text-center mb-12">
          <SectionLabel icon={BookOpen}>FAQ</SectionLabel>
          <h2 id="faq-heading" className="text-3xl sm:text-4xl font-bold mb-4 text-balance">
            Common questions
          </h2>
          <p className="text-lg text-muted-foreground text-pretty">
            Everything you need to know before getting started.
          </p>
        </div>
        <div className="space-y-2">
          {FAQ.map((item) => <FAQItem key={item.q} q={item.q} a={item.a} />)}
        </div>
      </section>

      {/* ─── FINAL CTA ─────────────────────────────────────── */}
      <section className="py-24 px-4 sm:px-6" aria-labelledby="cta-heading">
        <div className="max-w-3xl mx-auto bg-card border border-border rounded-3xl p-10 sm:p-16 text-center" style={{
          background: 'linear-gradient(135deg, hsl(var(--card)) 0%, hsl(var(--primary)/0.04) 100%)',
        }}>
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/8 border border-primary/20 text-primary text-xs font-semibold">
              <Zap className="h-3 w-3" aria-hidden /> Free to get started
            </div>
            <h2 id="cta-heading" className="text-3xl sm:text-5xl font-bold leading-tight text-balance">
              Start leaving your<br />
              <span className="text-primary">Tech FootPrint</span> today
            </h2>
            <p className="text-lg text-muted-foreground max-w-lg mx-auto text-pretty">
              Join students and institutions already using TechFootPrint to track, improve, and showcase coding excellence.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
              <Link to="/login">
                <button className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl bg-primary text-white font-semibold hover:bg-primary/90 transition-all shadow-md hover:shadow-lg hover:-translate-y-px active:translate-y-0">
                  Get Started Free <ArrowRight className="h-4 w-4" aria-hidden />
                </button>
              </Link>
              <button
                onClick={() => scrollTo('#students')}
                className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-xl border border-border bg-card font-semibold text-sm hover:bg-secondary transition-all hover:-translate-y-px active:translate-y-0"
              >
                <ExternalLink className="h-4 w-4" aria-hidden /> Explore Features
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ─── FOOTER ────────────────────────────────────────── */}
      <footer className="border-t border-border" aria-label="Site footer">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8 mb-10">
            {/* Brand */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-lg bg-primary flex items-center justify-center">
                  <Code2 className="h-3.5 w-3.5 text-white" aria-hidden />
                </div>
                <span className="font-bold">TechFootPrint</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                AI-powered competitive programming analytics for students and institutions.
              </p>
              <div className="flex flex-wrap gap-1.5">
                {['LeetCode', 'Codeforces', 'CodeChef'].map((p) => (
                  <span key={p} className="text-[10px] px-2 py-0.5 rounded-md bg-secondary text-muted-foreground">{p}</span>
                ))}
              </div>
            </div>

            {/* Product nav */}
            <nav aria-label="Footer product navigation">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Product</p>
              <ul className="space-y-2">
                {[
                  { label: 'For Students',     id: '#students'     },
                  { label: 'For Institutions', id: '#institutions' },
                  { label: 'AI Engine',        id: '#ai'           },
                  { label: 'How It Works',     id: '#how'          },
                ].map((l) => (
                  <li key={l.label}>
                    <button
                      onClick={() => scrollTo(l.id)}
                      className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {l.label}
                    </button>
                  </li>
                ))}
              </ul>
            </nav>

            {/* Platforms */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Platforms</p>
              <ul className="space-y-2">
                {PLATFORMS.map((p) => (
                  <li key={p} className="text-sm text-muted-foreground">{p}</li>
                ))}
              </ul>
            </div>

            {/* Tech stack */}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Built With</p>
              <ul className="space-y-1.5">
                {[
                  'PyTorch (custom model)',
                  'FastAPI + PostgreSQL',
                  'React + Tailwind CSS',
                  'Redis + Celery',
                  'Docker + Kubernetes',
                ].map((t) => (
                  <li key={t} className="text-xs text-muted-foreground font-mono">{t}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="border-t border-border pt-6 flex flex-col sm:flex-row justify-between items-center gap-3">
            <p className="text-xs text-muted-foreground">
              © {new Date().getFullYear()} TechFootPrint. All rights reserved.
            </p>
            <p className="text-xs text-muted-foreground">Made with care for competitive programmers</p>
          </div>
        </div>
      </footer>

    </div>
  )
}
