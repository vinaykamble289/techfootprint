import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Input'
import KPICard from '../components/ui/KPICard'
import PageHeader from '../components/ui/PageHeader'
import EmptyState from '../components/ui/EmptyState'
import { Button } from '../components/ui/Button'
import { usePageTitle } from '../hooks/usePageTitle'
import {
  Code2, Search, ExternalLink, Calendar, CheckCircle2,
  XCircle, Clock, AlertTriangle, ChevronLeft, ChevronRight,
} from 'lucide-react'
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
} from 'recharts'
import { submissionsApi } from '../services/api'
import { cn } from '../utils/cn'

/* ─── Constants ─────────────────────────────────────────── */
const STATUS_STYLE = {
  'Accepted':            { dot: 'bg-emerald-500', badge: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300' },
  'Wrong Answer':        { dot: 'bg-red-500',     badge: 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300' },
  'Time Limit Exceeded': { dot: 'bg-amber-500',   badge: 'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300' },
  'Runtime Error':       { dot: 'bg-purple-500',  badge: 'bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300' },
  'Compilation Error':   { dot: 'bg-slate-400',   badge: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300' },
}

const CHART_COLORS = {
  'Accepted': '#10b981',
  'Wrong Answer': '#ef4444',
  'TLE': '#f59e0b',
  'Runtime Error': '#8b5cf6',
  'Compilation Error': '#94a3b8',
}

const tooltipStyle = {
  background: 'hsl(var(--card))',
  border: '1px solid hsl(var(--border))',
  borderRadius: '8px',
  fontSize: '12px',
}

const PLATFORM_OPTIONS = [
  { value: '',            label: 'All Platforms' },
  { value: 'leetcode',    label: 'LeetCode' },
  { value: 'codeforces',  label: 'Codeforces' },
  { value: 'codechef',    label: 'CodeChef' },
  { value: 'hackerrank',  label: 'HackerRank' },
]

const DIFFICULTY_OPTIONS = [
  { value: '',       label: 'All Difficulties' },
  { value: 'easy',   label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard',   label: 'Hard' },
]

const STATUS_OPTIONS = [
  { value: '',                     label: 'All Statuses' },
  { value: 'Accepted',             label: 'Accepted' },
  { value: 'Wrong Answer',         label: 'Wrong Answer' },
  { value: 'Time Limit Exceeded',  label: 'TLE' },
  { value: 'Runtime Error',        label: 'Runtime Error' },
]

/* ─── Status badge ───────────────────────────────────────── */
function StatusBadge({ status }) {
  const style = STATUS_STYLE[status] ?? { badge: 'bg-secondary text-secondary-foreground' }
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-xs font-semibold px-2 py-0.5 rounded-full', style.badge)}>
      {style.dot && <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', style.dot)} aria-hidden />}
      {status}
    </span>
  )
}

/* ─── Difficulty badge ───────────────────────────────────── */
function DiffBadge({ difficulty }) {
  const map = { easy: 'diff-easy', medium: 'diff-medium', hard: 'diff-hard' }
  if (!difficulty) return null
  return (
    <span className={cn('text-[10px] font-semibold px-1.5 py-0.5 rounded-full capitalize', map[difficulty.toLowerCase()] ?? 'bg-secondary text-secondary-foreground')}>
      {difficulty}
    </span>
  )
}

/* ─── Main page ──────────────────────────────────────────── */
const PAGE_SIZE = 20

export default function Submissions() {
  usePageTitle('Submissions')
  const [search, setSearch]     = useState('')
  const [platform, setPlatform] = useState('')
  const [difficulty, setDifficulty] = useState('')
  const [status, setStatus]     = useState('')
  const [page, setPage]         = useState(1)

  const { data: stats } = useQuery({
    queryKey: ['submission-stats'],
    queryFn: () => submissionsApi.getStats(30),
    retry: 1,
  })

  const { data: submissions, isLoading } = useQuery({
    queryKey: ['submissions', search, platform, difficulty, status, page],
    queryFn: () => submissionsApi.getAll({
      skip: (page - 1) * PAGE_SIZE,
      limit: PAGE_SIZE,
      ...(search     && { search }),
      ...(platform   && { platform }),
      ...(difficulty && { difficulty }),
      ...(status     && { status }),
    }),
    retry: 1,
  })

  const totalPages = submissions?.total ? Math.ceil(submissions.total / PAGE_SIZE) : 1

  /* Chart data */
  const statusData = stats ? [
    { name: 'Accepted',       value: stats.accepted,             fill: CHART_COLORS['Accepted'] },
    { name: 'Wrong Answer',   value: stats.wrong_answer,         fill: CHART_COLORS['Wrong Answer'] },
    { name: 'TLE',            value: stats.time_limit_exceeded,  fill: CHART_COLORS['TLE'] },
    { name: 'Runtime Error',  value: stats.runtime_error,        fill: CHART_COLORS['Runtime Error'] },
  ].filter((d) => d.value > 0) : []

  const platformData = stats
    ? Object.entries(stats.by_platform ?? {})
        .map(([name, value]) => ({ name: name.charAt(0).toUpperCase() + name.slice(1), value }))
        .sort((a, b) => b.value - a.value)
    : []

  const acceptanceRate = stats?.total_submissions
    ? Math.round((stats.accepted / stats.total_submissions) * 100)
    : 0

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Submissions"
        description="Every problem attempt across all your connected platforms"
      />

      {/* KPIs */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard
            title="Total Submissions"
            value={stats.total_submissions ?? 0}
            icon={Code2}
            color="blue"
          />
          <KPICard
            title="Accepted"
            value={stats.accepted ?? 0}
            subtitle={`${acceptanceRate}% acceptance`}
            icon={CheckCircle2}
            color="green"
          />
          <KPICard
            title="Wrong Answer"
            value={stats.wrong_answer ?? 0}
            icon={XCircle}
            color="red"
          />
          <KPICard
            title="Time Limit Exceeded"
            value={stats.time_limit_exceeded ?? 0}
            icon={Clock}
            color="amber"
          />
        </div>
      )}

      {/* Charts */}
      {stats && statusData.length > 0 && (
        <div className="grid md:grid-cols-2 gap-5">
          {/* Status pie */}
          <div className="bi-section">
            <div className="bi-section-header">
              <p className="bi-section-title">Status Breakdown</p>
            </div>
            <div className="p-4">
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={72}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {statusData.map((d, i) => (
                      <Cell key={i} fill={d.fill} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-wrap justify-center gap-3 mt-2">
                {statusData.map((d) => (
                  <div key={d.name} className="flex items-center gap-1.5">
                    <div className="h-2 w-2 rounded-full shrink-0" style={{ background: d.fill }} />
                    <span className="text-xs text-muted-foreground">
                      {d.name} <strong className="text-foreground tabular-nums">{d.value}</strong>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Platform bar */}
          <div className="bi-section">
            <div className="bi-section-header">
              <p className="bi-section-title">By Platform</p>
            </div>
            <div className="p-4">
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={platformData} margin={{ top: 4, right: 4, bottom: 4, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} allowDecimals={false} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v) => [v, 'Submissions']} />
                  <Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" aria-hidden />
          <Input
            type="search"
            placeholder="Search problems…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            className="pl-9"
            aria-label="Search submissions"
          />
        </div>
        <Select value={platform} onChange={(e) => { setPlatform(e.target.value); setPage(1) }} aria-label="Filter by platform">
          {PLATFORM_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </Select>
        <Select value={difficulty} onChange={(e) => { setDifficulty(e.target.value); setPage(1) }} aria-label="Filter by difficulty">
          {DIFFICULTY_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </Select>
        <Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }} aria-label="Filter by status">
          {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </Select>
      </div>

      {/* Submissions list */}
      <div className="bi-section">
        <div className="bi-section-header">
          <p className="bi-section-title">
            {isLoading ? 'Loading…' : `${submissions?.total ?? 0} submissions`}
          </p>
        </div>

        {isLoading ? (
          <div className="divide-y divide-border">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="px-5 py-4 space-y-2">
                <div className="h-4 skeleton rounded w-1/2" />
                <div className="h-3 skeleton rounded w-1/3" />
              </div>
            ))}
          </div>
        ) : !submissions?.submissions?.length ? (
          <EmptyState
            icon={Code2}
            title="No submissions found"
            message="Try adjusting your filters, or sync a platform to pull in your latest submissions."
          />
        ) : (
          <div className="divide-y divide-border">
            {submissions.submissions.map((s) => (
              <SubmissionRow key={s.id} submission={s} />
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-border">
            <p className="text-xs text-muted-foreground">
              Page <strong>{page}</strong> of <strong>{totalPages}</strong>
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                aria-label="Previous page"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden /> Prev
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => p + 1)}
                disabled={page >= totalPages}
                aria-label="Next page"
              >
                Next <ChevronRight className="h-3.5 w-3.5" aria-hidden />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

/* ─── Submission row ─────────────────────────────────────── */
function SubmissionRow({ submission: s }) {
  const date = s.submission_time
    ? new Date(s.submission_time).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
    : null

  return (
    <div className="flex items-center gap-4 px-5 py-3.5 hover:bg-secondary/30 transition-colors">
      {/* Status indicator */}
      <div className={cn(
        'h-2 w-2 rounded-full shrink-0 mt-0.5',
        STATUS_STYLE[s.status]?.dot ?? 'bg-muted-foreground',
      )} aria-hidden />

      {/* Details */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="text-sm font-medium truncate">{s.problem_title ?? s.problem_id}</p>
          <DiffBadge difficulty={s.difficulty} />
          <span className="text-xs text-muted-foreground capitalize">{s.platform}</span>
        </div>
        <div className="flex items-center gap-3 mt-0.5 text-xs text-muted-foreground flex-wrap">
          {date && (
            <span className="flex items-center gap-1">
              <Calendar className="h-3 w-3 shrink-0" aria-hidden />{date}
            </span>
          )}
          {s.language  && <span>{s.language}</span>}
          {s.runtime   && <span>Runtime: {s.runtime}</span>}
          {s.memory    && <span>Memory: {s.memory}</span>}
        </div>
      </div>

      {/* Status + link */}
      <div className="flex items-center gap-2 shrink-0">
        <StatusBadge status={s.status} />
        {s.submission_url && (
          <a
            href={s.submission_url}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1 rounded hover:text-primary text-muted-foreground transition-colors"
            aria-label="Open submission"
          >
            <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          </a>
        )}
      </div>
    </div>
  )
}
