import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { dashboardApi } from '../services/dashboardApi'
import { intelligenceApi } from '../services/intelligenceApi'
import KPICard from '../components/ui/KPICard'
import { usePageTitle } from '../hooks/usePageTitle'
import {
  Building2, Users, TrendingUp, Trophy, AlertCircle, GraduationCap,
  BarChart3, Activity, Target, Download, Github, Swords, AlertTriangle,
  TrendingDown, CheckCircle, XCircle, Clock, Zap, BookOpen, Bot,
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, AreaChart, Area, LineChart, Line,
} from 'recharts'
import { cn } from '../utils/cn'

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#14b8a6', '#f97316', '#ec4899']

const TOOLTIP_STYLE = {
  background: 'hsl(var(--card))',
  border: '1px solid hsl(var(--border))',
  borderRadius: '8px',
  fontSize: '12px',
}

const TABS = [
  { id: 'overview',   label: 'Overview',   icon: Building2 },
  { id: 'scoreboard', label: 'Scoreboard', icon: Trophy },
  { id: 'risk',       label: 'Risk Report', icon: AlertTriangle },
  { id: 'github',     label: 'GitHub',     icon: Github },
  { id: 'contests',   label: 'Contests',   icon: Swords },
  { id: 'forecast',   label: 'Forecast',   icon: TrendingUp },
]

function StatusBadge({ status }) {
  const cfg = {
    Excellent:        'bg-purple-500/15 text-purple-600',
    Ready:            'bg-emerald-500/15 text-emerald-600',
    Moderate:         'bg-yellow-500/15 text-yellow-600',
    'Needs Work':     'bg-red-500/15 text-red-500',
  }[status] || 'bg-secondary text-muted-foreground'
  return <span className={cn('text-xs px-2 py-0.5 rounded-full font-medium', cfg)}>{status}</span>
}

function RiskBadge({ level }) {
  const cfg = {
    high:   'bg-red-500/15 text-red-500',
    medium: 'bg-yellow-500/15 text-yellow-600',
    low:    'bg-blue-500/15 text-blue-500',
  }[level] || 'bg-secondary text-muted-foreground'
  return <span className={cn('text-xs px-2 py-0.5 rounded-full font-medium capitalize', cfg)}>{level} risk</span>
}

// ── Overview Tab ──────────────────────────────────────────────────────────────
function OverviewTab({ kpis, mgmt, monthly, skillMatrix }) {
  const placement = kpis?.placement_readiness || {}
  const batchKpis = kpis?.batch_kpis || []

  const rawDepts = mgmt?.departments
  const departments = Array.isArray(rawDepts)
    ? rawDepts
    : rawDepts && typeof rawDepts === 'object'
      ? Object.entries(rawDepts).map(([name, count]) => ({ name, student_count: count, avg_problems: 0 }))
      : []

  const placementData = [
    { name: 'Ready (≥150)', value: placement.ready || 0, color: '#10b981' },
    { name: 'Moderate (50-149)', value: placement.moderate || 0, color: '#f59e0b' },
    { name: 'Needs Work (<50)', value: placement.needs_work || 0, color: '#ef4444' },
  ].filter(d => d.value > 0)

  const deptData = departments.map((d, i) => ({
    name: d.name || d.department || 'Unknown',
    avg: d.avg_problems || 0,
    students: d.students || d.student_count || 0,
    fill: COLORS[i % COLORS.length],
  }))

  const trendData = monthly?.trend || []

  // Skill matrix — top 3 skills per dept
  const matrixDepts = Object.entries(skillMatrix?.matrix || {}).slice(0, 6)

  return (
    <div className="space-y-6">
      {/* Placement + Dept chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bi-section">
          <div className="bi-section-header"><p className="bi-section-title">Placement Readiness</p></div>
          <div className="p-4">
            {placementData.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie data={placementData} cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={3} dataKey="value">
                      {placementData.map((d, i) => <Cell key={i} fill={d.color} />)}
                    </Pie>
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-1.5 mt-2">
                  {placementData.map(d => (
                    <div key={d.name} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-2 rounded-full" style={{ background: d.color }} />
                        <span className="text-muted-foreground">{d.name}</span>
                      </div>
                      <span className="font-semibold">{d.value}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">No data</div>
            )}
          </div>
        </div>

        <div className="bi-section lg:col-span-2">
          <div className="bi-section-header"><p className="bi-section-title">Avg. Problems by Department</p></div>
          <div className="p-4">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={deptData} margin={{ bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} angle={-20} textAnchor="end" />
                <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="avg" name="Avg Problems" radius={[4,4,0,0]}>
                  {deptData.map((d, i) => <Cell key={i} fill={d.fill} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Monthly trend */}
      {trendData.length > 0 && (
        <div className="bi-section">
          <div className="bi-section-header"><p className="bi-section-title">Monthly Activity Trend</p></div>
          <div className="p-4">
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="problemsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="activeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area type="monotone" dataKey="problems_solved" name="Problems Solved" stroke="#3b82f6" fill="url(#problemsGrad)" strokeWidth={2} />
                <Area type="monotone" dataKey="active_students" name="Active Students" stroke="#10b981" fill="url(#activeGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Skill matrix */}
      {matrixDepts.length > 0 && (
        <div className="bi-section">
          <div className="bi-section-header"><p className="bi-section-title">Skill Coverage Matrix</p></div>
          <div className="p-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-2 pr-4 text-muted-foreground font-medium">Department</th>
                  <th className="text-left py-2 pr-4 text-muted-foreground font-medium">Students</th>
                  <th className="text-left py-2 text-muted-foreground font-medium">Top Skills (Coverage %)</th>
                </tr>
              </thead>
              <tbody>
                {matrixDepts.map(([dept, data]) => (
                  <tr key={dept} className="border-b border-border/50 hover:bg-secondary/30">
                    <td className="py-2 pr-4 font-medium">{dept}</td>
                    <td className="py-2 pr-4 text-muted-foreground">{data.student_count}</td>
                    <td className="py-2">
                      <div className="flex flex-wrap gap-1.5">
                        {(data.skills || []).slice(0, 5).map((s, i) => (
                          <span key={i} className="px-2 py-0.5 bg-primary/10 text-primary text-xs rounded-full capitalize">
                            {s.skill} {s.coverage_pct}%
                          </span>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Batch cards */}
      {batchKpis.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {batchKpis.map((b, i) => (
            <div key={i} className="bi-section p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <GraduationCap className="h-5 w-5 text-primary" />
                  <h3 className="font-semibold">Batch {b.batch_year}</h3>
                </div>
                <span className="text-xs text-muted-foreground">{b.student_count} students</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-secondary rounded-lg p-3 text-center">
                  <p className="text-xl font-bold text-primary">{b.avg_problems}</p>
                  <p className="text-xs text-muted-foreground">Avg Problems</p>
                </div>
                <div className="bg-secondary rounded-lg p-3 text-center">
                  <p className="text-xl font-bold text-emerald-600">{b.ready_count}</p>
                  <p className="text-xs text-muted-foreground">Ready</p>
                </div>
              </div>
              <div className="mt-3">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-muted-foreground">Placement readiness</span>
                  <span className="font-medium">{Math.round(b.ready_count / Math.max(b.student_count, 1) * 100)}%</span>
                </div>
                <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-400 rounded-full" style={{ width: `${b.ready_count / Math.max(b.student_count, 1) * 100}%` }} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ── Scoreboard Tab ────────────────────────────────────────────────────────────
function ScoreboardTab({ data }) {
  const [dept, setDept] = useState('')
  const [batch, setBatch] = useState('')

  const { data: scoreboard, isLoading } = useQuery({
    queryKey: ['management-scoreboard', dept, batch],
    queryFn: () => dashboardApi.getManagementScoreboard({
      limit: 50,
      ...(dept && { department: dept }),
      ...(batch && { batch_year: parseInt(batch) }),
    }),
    staleTime: 120000,
  })

  const rows = scoreboard?.scoreboard || []

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <input
          value={dept}
          onChange={e => setDept(e.target.value)}
          placeholder="Filter by department..."
          className="rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
        />
        <input
          value={batch}
          onChange={e => setBatch(e.target.value)}
          placeholder="Filter by batch year..."
          type="number"
          className="rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 w-40"
        />
      </div>

      <div className="bi-section">
        <div className="bi-section-header">
          <p className="bi-section-title">College Scoreboard</p>
          <p className="text-xs text-muted-foreground">{scoreboard?.total || 0} students</p>
        </div>
        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="p-8 text-center text-muted-foreground text-sm">Loading...</div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-secondary/30">
                  <th className="text-left py-3 px-4 text-muted-foreground font-medium w-12">#</th>
                  <th className="text-left py-3 px-4 text-muted-foreground font-medium">Student</th>
                  <th className="text-left py-3 px-4 text-muted-foreground font-medium">Dept</th>
                  <th className="text-left py-3 px-4 text-muted-foreground font-medium">Batch</th>
                  <th className="text-right py-3 px-4 text-muted-foreground font-medium">Total</th>
                  <th className="text-right py-3 px-4 text-muted-foreground font-medium">Hard</th>
                  <th className="text-right py-3 px-4 text-muted-foreground font-medium">Streak</th>
                  <th className="text-center py-3 px-4 text-muted-foreground font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.user_id} className="border-b border-border/50 hover:bg-secondary/30 transition-colors">
                    <td className="py-3 px-4">
                      <span className={cn(
                        'text-sm font-bold',
                        r.rank === 1 ? 'text-yellow-500' :
                        r.rank === 2 ? 'text-gray-400' :
                        r.rank === 3 ? 'text-amber-600' : 'text-muted-foreground'
                      )}>
                        {r.rank <= 3 ? ['🥇','🥈','🥉'][r.rank-1] : r.rank}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium">{r.full_name || r.username}</p>
                      <p className="text-xs text-muted-foreground">@{r.username}</p>
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">{r.department || '—'}</td>
                    <td className="py-3 px-4 text-muted-foreground">{r.batch_year || '—'}</td>
                    <td className="py-3 px-4 text-right font-semibold">{r.total_problems}</td>
                    <td className="py-3 px-4 text-right text-red-500 font-medium">{r.hard_solved}</td>
                    <td className="py-3 px-4 text-right text-amber-500">{r.current_streak}d</td>
                    <td className="py-3 px-4 text-center"><StatusBadge status={r.status} /></td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr><td colSpan={8} className="py-12 text-center text-muted-foreground">No data available</td></tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Risk Report Tab ───────────────────────────────────────────────────────────
function RiskTab() {
  const { data: risk, isLoading } = useQuery({
    queryKey: ['risk-report'],
    queryFn: () => dashboardApi.getRiskReport(14),
    staleTime: 120000,
  })

  const { data: gaps } = useQuery({
    queryKey: ['curriculum-gaps-risk'],
    queryFn: () => intelligenceApi.getCurriculumGaps('product_companies'),
    staleTime: 300000,
  })

  const students = risk?.students || []
  const insights = gaps?.ai_insights || []

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="kpi-card text-center py-5">
          <p className="text-3xl font-bold text-red-500">{risk?.high_risk || 0}</p>
          <p className="text-xs text-muted-foreground mt-1">High Risk</p>
        </div>
        <div className="kpi-card text-center py-5">
          <p className="text-3xl font-bold text-yellow-500">{risk?.medium_risk || 0}</p>
          <p className="text-xs text-muted-foreground mt-1">Medium Risk</p>
        </div>
        <div className="kpi-card text-center py-5">
          <p className="text-3xl font-bold text-blue-500">{risk?.total_at_risk || 0}</p>
          <p className="text-xs text-muted-foreground mt-1">Total At Risk</p>
        </div>
        <div className="kpi-card text-center py-5">
          <p className="text-3xl font-bold text-emerald-500">
            {students.filter(s => s.mentor_assigned).length}
          </p>
          <p className="text-xs text-muted-foreground mt-1">Mentor Assigned</p>
        </div>
      </div>

      {/* AI Insights */}
      {insights.length > 0 && (
        <div className="rounded-xl border border-yellow-500/30 bg-yellow-500/5 p-4 space-y-2">
          <p className="text-sm font-semibold flex items-center gap-2">
            <Bot className="h-4 w-4 text-yellow-500" />
            AI Curriculum Insights
          </p>
          {insights.map((ins, i) => (
            <p key={i} className="text-sm text-muted-foreground">• {ins}</p>
          ))}
        </div>
      )}

      {/* Risk table */}
      <div className="bi-section">
        <div className="bi-section-header">
          <p className="bi-section-title">At-Risk Students</p>
          <p className="text-xs text-muted-foreground">{risk?.criteria}</p>
        </div>
        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="p-8 text-center text-muted-foreground text-sm">Loading...</div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-secondary/30">
                  <th className="text-left py-3 px-4 text-muted-foreground font-medium">Student</th>
                  <th className="text-left py-3 px-4 text-muted-foreground font-medium">Dept</th>
                  <th className="text-left py-3 px-4 text-muted-foreground font-medium">Batch</th>
                  <th className="text-right py-3 px-4 text-muted-foreground font-medium">Problems</th>
                  <th className="text-right py-3 px-4 text-muted-foreground font-medium">Days Inactive</th>
                  <th className="text-center py-3 px-4 text-muted-foreground font-medium">Risk</th>
                  <th className="text-center py-3 px-4 text-muted-foreground font-medium">Mentor</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s.user_id} className="border-b border-border/50 hover:bg-secondary/30">
                    <td className="py-3 px-4">
                      <p className="font-medium">{s.full_name || s.username}</p>
                      <p className="text-xs text-muted-foreground">@{s.username}</p>
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">{s.department || '—'}</td>
                    <td className="py-3 px-4 text-muted-foreground">{s.batch_year || '—'}</td>
                    <td className="py-3 px-4 text-right font-semibold">{s.total_problems}</td>
                    <td className="py-3 px-4 text-right text-muted-foreground">
                      {s.days_inactive >= 999 ? 'Never' : `${s.days_inactive}d`}
                    </td>
                    <td className="py-3 px-4 text-center"><RiskBadge level={s.risk_level} /></td>
                    <td className="py-3 px-4 text-center">
                      {s.mentor_assigned
                        ? <CheckCircle className="h-4 w-4 text-emerald-500 mx-auto" />
                        : <XCircle className="h-4 w-4 text-muted-foreground mx-auto" />
                      }
                    </td>
                  </tr>
                ))}
                {students.length === 0 && (
                  <tr><td colSpan={7} className="py-12 text-center text-muted-foreground">No at-risk students found</td></tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}

// ── GitHub Tab ────────────────────────────────────────────────────────────────
function GitHubTab() {
  const { data: ghReport, isLoading } = useQuery({
    queryKey: ['github-report'],
    queryFn: dashboardApi.getGitHubReport,
    staleTime: 300000,
  })

  const byDept = ghReport?.by_department || []
  const topStudents = ghReport?.top_github_students || []

  const deptChartData = byDept.map((d, i) => ({
    name: d.department,
    with_github: d.with_github,
    without: d.total - d.with_github,
    pct: d.adoption_pct,
    fill: COLORS[i % COLORS.length],
  }))

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="kpi-card text-center py-5">
          <p className="text-3xl font-bold text-primary">{ghReport?.with_github || 0}</p>
          <p className="text-xs text-muted-foreground mt-1">With GitHub</p>
        </div>
        <div className="kpi-card text-center py-5">
          <p className="text-3xl font-bold text-red-500">{ghReport?.without_github || 0}</p>
          <p className="text-xs text-muted-foreground mt-1">Without GitHub</p>
        </div>
        <div className="kpi-card text-center py-5">
          <p className="text-3xl font-bold text-emerald-500">{ghReport?.adoption_rate || 0}%</p>
          <p className="text-xs text-muted-foreground mt-1">Adoption Rate</p>
        </div>
        <div className="kpi-card text-center py-5">
          <p className="text-3xl font-bold text-purple-500">{ghReport?.analyzed_count || 0}</p>
          <p className="text-xs text-muted-foreground mt-1">Profiles Analyzed</p>
        </div>
      </div>

      {(ghReport?.adoption_rate || 0) < 50 && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-4">
          <p className="text-sm font-semibold text-red-500 mb-1">⚠️ Low GitHub Adoption</p>
          <p className="text-sm text-muted-foreground">
            Only {ghReport?.adoption_rate}% of students have GitHub connected. Recommend making GitHub
            mandatory and running a workshop on version control and open-source contribution.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Adoption by dept */}
        <div className="bi-section">
          <div className="bi-section-header"><p className="bi-section-title">GitHub Adoption by Department</p></div>
          <div className="p-4">
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={deptChartData} layout="vertical">
                <XAxis type="number" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} width={80} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="with_github" name="With GitHub" fill="#10b981" radius={[0,4,4,0]} stackId="a" />
                <Bar dataKey="without" name="Without" fill="#ef4444" radius={[0,4,4,0]} stackId="a" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top GitHub students */}
        <div className="bi-section">
          <div className="bi-section-header"><p className="bi-section-title">Top GitHub Students</p></div>
          <div className="divide-y divide-border">
            {topStudents.length > 0 ? topStudents.map((s, i) => (
              <div key={i} className="flex items-center gap-3 p-4 hover:bg-secondary/30">
                <span className="text-muted-foreground text-sm w-6 text-center">{i + 1}</span>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{s.full_name || s.username}</p>
                  <p className="text-xs text-muted-foreground">
                    @{s.github_username} · {s.department || 'N/A'}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-semibold">{Math.round(s.maturity_score || 0)}</p>
                  <p className="text-xs text-muted-foreground">maturity</p>
                </div>
              </div>
            )) : (
              <div className="p-8 text-center text-muted-foreground text-sm">No analyzed profiles yet</div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Contests Tab ──────────────────────────────────────────────────────────────
function ContestsTab() {
  const { data: contest, isLoading } = useQuery({
    queryKey: ['contest-report'],
    queryFn: dashboardApi.getContestReport,
    staleTime: 300000,
  })

  const topPerformers = contest?.top_performers || []
  const byDept = contest?.by_department || []

  const deptData = byDept.map((d, i) => ({
    name: d.department,
    participants: d.participants,
    contests: d.total_contests,
    fill: COLORS[i % COLORS.length],
  }))

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="kpi-card text-center py-5">
          <p className="text-3xl font-bold text-primary">{contest?.students_participated || 0}</p>
          <p className="text-xs text-muted-foreground mt-1">Participated</p>
        </div>
        <div className="kpi-card text-center py-5">
          <p className="text-3xl font-bold text-emerald-500">{contest?.participation_rate || 0}%</p>
          <p className="text-xs text-muted-foreground mt-1">Participation Rate</p>
        </div>
        <div className="kpi-card text-center py-5">
          <p className="text-3xl font-bold text-amber-500">{contest?.avg_rating || 0}</p>
          <p className="text-xs text-muted-foreground mt-1">Avg Rating</p>
        </div>
        <div className="kpi-card text-center py-5">
          <p className="text-3xl font-bold text-purple-500">{contest?.max_rating || 0}</p>
          <p className="text-xs text-muted-foreground mt-1">Max Rating</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top performers */}
        <div className="bi-section">
          <div className="bi-section-header"><p className="bi-section-title">Top Contest Performers</p></div>
          <div className="divide-y divide-border">
            {topPerformers.length > 0 ? topPerformers.map((p, i) => (
              <div key={i} className="flex items-center gap-3 p-4 hover:bg-secondary/30">
                <span className={cn(
                  'text-sm font-bold w-6 text-center',
                  i === 0 ? 'text-yellow-500' : i === 1 ? 'text-gray-400' : i === 2 ? 'text-amber-600' : 'text-muted-foreground'
                )}>
                  {i < 3 ? ['🥇','🥈','🥉'][i] : i + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm">{p.full_name || p.username}</p>
                  <p className="text-xs text-muted-foreground">{p.department || 'N/A'} · {p.contests_count} contests</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-bold text-primary">{p.max_rating}</p>
                  <p className="text-xs text-muted-foreground">max rating</p>
                </div>
              </div>
            )) : (
              <div className="p-8 text-center text-muted-foreground text-sm">No contest data available</div>
            )}
          </div>
        </div>

        {/* By department */}
        <div className="bi-section">
          <div className="bi-section-header"><p className="bi-section-title">Participation by Department</p></div>
          <div className="p-4">
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={deptData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="participants" name="Participants" fill="#3b82f6" radius={[4,4,0,0]} />
                <Bar dataKey="contests" name="Total Entries" fill="#10b981" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Forecast Tab ──────────────────────────────────────────────────────────────
function ForecastTab() {
  const { data: forecast, isLoading } = useQuery({
    queryKey: ['placement-forecast'],
    queryFn: dashboardApi.getPlacementForecast,
    staleTime: 300000,
  })

  const milestones = [
    { label: 'Current', count: forecast?.current_ready || 0, pct: forecast?.current_ready_pct || 0, color: 'bg-gray-400' },
    { label: '3 Months', count: forecast?.forecast_3m || 0, pct: forecast?.forecast_3m_pct || 0, color: 'bg-blue-400' },
    { label: '6 Months', count: forecast?.forecast_6m || 0, pct: forecast?.forecast_6m_pct || 0, color: 'bg-emerald-400' },
    { label: '12 Months', count: forecast?.forecast_12m || 0, pct: forecast?.forecast_12m_pct || 0, color: 'bg-purple-400' },
  ]

  const chartData = milestones.map(m => ({ name: m.label, ready: m.count, pct: m.pct }))

  return (
    <div className="space-y-6">
      {/* Confidence badge */}
      {forecast?.confidence && (
        <div className={cn(
          'inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium',
          forecast.confidence === 'medium' ? 'bg-yellow-500/10 text-yellow-600' : 'bg-red-500/10 text-red-500'
        )}>
          <Activity className="h-4 w-4" />
          Forecast confidence: {forecast.confidence}
          {forecast.monthly_avg_problems_per_student > 0 && (
            <span className="text-muted-foreground ml-1">
              · {forecast.monthly_avg_problems_per_student} avg problems/student/month
            </span>
          )}
        </div>
      )}

      {/* Milestone cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {milestones.map((m, i) => (
          <div key={i} className="bi-section p-5">
            <p className="text-xs text-muted-foreground mb-2">{m.label}</p>
            <p className="text-3xl font-bold">{m.count}</p>
            <p className="text-sm text-muted-foreground">placement ready</p>
            <div className="mt-3">
              <div className="flex justify-between text-xs mb-1">
                <span className="text-muted-foreground">of {forecast?.total_students || 0}</span>
                <span className="font-medium">{m.pct}%</span>
              </div>
              <div className="h-2 bg-secondary rounded-full overflow-hidden">
                <div className={cn('h-full rounded-full transition-all', m.color)} style={{ width: `${m.pct}%` }} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Trajectory chart */}
      <div className="bi-section">
        <div className="bi-section-header"><p className="bi-section-title">Placement Readiness Trajectory</p></div>
        <div className="p-4">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
              <YAxis tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                formatter={(v, name) => [v, name === 'ready' ? 'Students Ready' : 'Percentage']}
              />
              <Bar dataKey="ready" name="Students Ready" fill="#3b82f6" radius={[6,6,0,0]}>
                {chartData.map((_, i) => (
                  <Cell key={i} fill={['#6b7280','#3b82f6','#10b981','#8b5cf6'][i]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recommendations */}
      <div className="bi-section p-5">
        <p className="font-semibold mb-3 flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-primary" />
          Recommendations to Accelerate Placement Readiness
        </p>
        <div className="space-y-2 text-sm text-muted-foreground">
          {[
            'Run weekly DSA contests to build competitive programming habits',
            'Assign mandatory LeetCode study plans for students below 50 problems',
            'Introduce system design workshops for final-year students',
            'Make GitHub project submission mandatory for all courses',
            'Partner with placement training providers for mock interviews',
          ].map((rec, i) => (
            <p key={i} className="flex items-start gap-2">
              <span className="text-primary mt-0.5">→</span>
              {rec}
            </p>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function ManagementDashboard() {
  const [activeTab, setActiveTab] = useState('overview')
  usePageTitle('Management Dashboard')

  const { data: kpis, isLoading: kpiLoading } = useQuery({
    queryKey: ['college-kpis'],
    queryFn: dashboardApi.getCollegeKPIs,
    refetchInterval: 300000,
  })

  const { data: mgmt, isLoading: mgmtLoading } = useQuery({
    queryKey: ['management-overview'],
    queryFn: dashboardApi.getManagementOverview,
    refetchInterval: 300000,
  })

  const { data: monthly } = useQuery({
    queryKey: ['monthly-progress'],
    queryFn: () => dashboardApi.getMonthlyProgress(6),
    staleTime: 300000,
  })

  const { data: skillMatrix } = useQuery({
    queryKey: ['skill-matrix'],
    queryFn: dashboardApi.getSkillMatrix,
    staleTime: 300000,
  })

  const isLoading = kpiLoading || mgmtLoading
  const placement = kpis?.placement_readiness || {}

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="page-title">Management Intelligence</h1>
          <p className="page-description">
            College-wide analytics, KPIs, risk reports, and placement forecasts
          </p>
        </div>
        <a
          href="/chatbot"
          className="flex items-center gap-2 text-sm font-medium bg-primary text-primary-foreground px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors"
        >
          <Bot className="h-4 w-4" />
          Ask AI Assistant
        </a>
      </div>

      {/* Top KPIs — always visible */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard title="Total Students" value={kpis?.total_students ?? 0} icon={Users} color="blue" loading={isLoading} />
        <KPICard
          title="Active (7 days)"
          value={kpis?.active_7d ?? 0}
          subtitle={`${kpis?.engagement_rate ?? 0}% engagement`}
          icon={Activity}
          color="green"
          loading={isLoading}
        />
        <KPICard
          title="Avg. Problems"
          value={kpis?.avg_problems_per_student ?? 0}
          subtitle="per student"
          icon={TrendingUp}
          color="purple"
          loading={isLoading}
        />
        <KPICard
          title="Placement Ready"
          value={`${placement.ready_pct ?? 0}%`}
          subtitle={`${placement.ready ?? 0} students`}
          icon={Trophy}
          color="amber"
          loading={isLoading}
        />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard title="Total Problems Solved" value={(kpis?.total_problems_solved ?? 0).toLocaleString()} icon={BarChart3} color="teal" loading={isLoading} />
        <KPICard title="Platform Connections" value={kpis?.platform_connections ?? 0} icon={Target} color="blue" loading={isLoading} />
        <KPICard title="Avg. Streak" value={`${kpis?.avg_streak ?? 0}d`} icon={Activity} color="amber" loading={isLoading} />
        <KPICard title="Needs Attention" value={placement.needs_work ?? 0} icon={AlertCircle} color="red" loading={isLoading} />
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-secondary p-1 rounded-xl w-fit flex-wrap">
        {TABS.map(t => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all',
              activeTab === t.id
                ? 'bg-card shadow-sm text-foreground'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <t.icon className="h-4 w-4" />
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === 'overview' && (
        <OverviewTab kpis={kpis} mgmt={mgmt} monthly={monthly} skillMatrix={skillMatrix} />
      )}
      {activeTab === 'scoreboard' && <ScoreboardTab data={kpis} />}
      {activeTab === 'risk' && <RiskTab />}
      {activeTab === 'github' && <GitHubTab />}
      {activeTab === 'contests' && <ContestsTab />}
      {activeTab === 'forecast' && <ForecastTab />}
    </div>
  )
}
