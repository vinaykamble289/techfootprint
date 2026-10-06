import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { intelligenceApi } from '../services/intelligenceApi'
import { usePageTitle } from '../hooks/usePageTitle'
import { Select } from '../components/ui/Input'
import {
  AlertTriangle, TrendingUp, BarChart3, BookOpen,
  Building2, Lightbulb, CheckCircle, XCircle, Activity
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Cell, AreaChart, Area, RadarChart, Radar, PolarGrid, PolarAngleAxis
} from 'recharts'
import { cn } from '../utils/cn'

const SEVERITY_CONFIG = {
  critical: { color: 'text-red-500', bg: 'bg-red-500/10 border-red-500/30', bar: '#ef4444', dot: '🔴' },
  high:     { color: 'text-orange-500', bg: 'bg-orange-500/10 border-orange-500/30', bar: '#f97316', dot: '🟠' },
  medium:   { color: 'text-yellow-500', bg: 'bg-yellow-500/10 border-yellow-500/30', bar: '#eab308', dot: '🟡' },
  low:      { color: 'text-green-500', bg: 'bg-green-500/10 border-green-500/30', bar: '#22c55e', dot: '🟢' },
}

const INDUSTRY_OPTIONS = [
  { value: 'product_companies', label: 'Product Companies (FAANG/MAANG)' },
  { value: 'service_companies', label: 'Service Companies (TCS/Infosys)' },
  { value: 'startups', label: 'Startups' },
  { value: 'data_science', label: 'Data Science / ML' },
]

function GapCard({ gap }) {
  const cfg = SEVERITY_CONFIG[gap.severity] || SEVERITY_CONFIG.medium
  const coveragePct = gap.coverage_pct || 0

  return (
    <div className={cn('rounded-xl border p-4', cfg.bg)}>
      <div className="flex items-start justify-between gap-2 mb-3">
        <div>
          <p className="font-semibold text-sm capitalize">{gap.skill}</p>
          <p className={cn('text-xs mt-0.5', cfg.color)}>
            {cfg.dot} {gap.severity} gap
          </p>
        </div>
        <div className="text-right shrink-0">
          <p className="text-lg font-bold">{coveragePct}%</p>
          <p className="text-xs text-muted-foreground">coverage</p>
        </div>
      </div>
      <div className="h-2 bg-background/50 rounded-full overflow-hidden mb-2">
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${coveragePct}%`, background: cfg.bar }}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        {gap.students_missing} students missing this skill
      </p>
      {gap.recommendation && (
        <p className="text-xs text-muted-foreground mt-1 italic">{gap.recommendation}</p>
      )}
    </div>
  )
}

function DeptCard({ dept, index }) {
  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#14b8a6']
  const color = COLORS[index % COLORS.length]
  const tierColor = {
    Excellent: 'text-emerald-500',
    Good: 'text-blue-500',
    Average: 'text-yellow-500',
    'Needs Improvement': 'text-red-500',
  }[dept.performance_tier] || 'text-foreground'

  return (
    <div className="kpi-card">
      <div className="flex items-center gap-2 mb-3">
        <div className="h-3 w-3 rounded-full" style={{ background: color }} />
        <p className="font-semibold text-sm truncate">{dept.department}</p>
        <span className={cn('text-xs ml-auto', tierColor)}>{dept.performance_tier}</span>
      </div>
      <div className="grid grid-cols-3 gap-2 text-center">
        <div>
          <p className="text-lg font-bold">{dept.total_students}</p>
          <p className="text-xs text-muted-foreground">Students</p>
        </div>
        <div>
          <p className="text-lg font-bold text-primary">{dept.avg_problems_solved}</p>
          <p className="text-xs text-muted-foreground">Avg Problems</p>
        </div>
        <div>
          <p className="text-lg font-bold text-emerald-500">{dept.placement_readiness_pct}%</p>
          <p className="text-xs text-muted-foreground">Ready</p>
        </div>
      </div>
      <div className="mt-3">
        <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
          <div
            className="h-full rounded-full bg-emerald-400 transition-all"
            style={{ width: `${dept.placement_readiness_pct}%` }}
          />
        </div>
      </div>
    </div>
  )
}

export default function GapAnalysis() {
  const [activeTab, setActiveTab] = useState('curriculum')
  const [industry, setIndustry] = useState('product_companies')
  usePageTitle('Gap Analysis')

  const { data: curriculumGaps, isLoading: gapsLoading, refetch: refetchGaps } = useQuery({
    queryKey: ['curriculum-gaps', industry],
    queryFn: () => intelligenceApi.getCurriculumGaps(industry),
    staleTime: 300000,
  })

  const { data: deptComparison, isLoading: deptLoading } = useQuery({
    queryKey: ['dept-comparison'],
    queryFn: intelligenceApi.getDepartmentComparison,
    staleTime: 300000,
  })

  const { data: trends, isLoading: trendsLoading } = useQuery({
    queryKey: ['employability-trends'],
    queryFn: () => intelligenceApi.getEmployabilityTrends(6),
    staleTime: 300000,
  })

  const { data: training } = useQuery({
    queryKey: ['training-recommendations'],
    queryFn: intelligenceApi.getTrainingRecommendations,
    staleTime: 300000,
  })

  const tabs = [
    { id: 'curriculum', label: 'Curriculum Gaps', icon: AlertTriangle },
    { id: 'departments', label: 'Departments', icon: Building2 },
    { id: 'trends', label: 'Trends', icon: TrendingUp },
    { id: 'training', label: 'Training Plan', icon: BookOpen },
  ]

  const gaps = curriculumGaps?.gaps || []
  const insights = curriculumGaps?.ai_insights || []
  const departments = deptComparison?.departments || []
  const trendData = trends?.trends || []

  // Bar chart data for skill coverage
  const coverageData = (curriculumGaps?.required_skills || []).map(skill => ({
    skill: skill.length > 12 ? skill.slice(0, 12) + '…' : skill,
    fullSkill: skill,
    coverage: curriculumGaps?.skill_coverage?.[skill] || 0,
    fill: (curriculumGaps?.skill_coverage?.[skill] || 0) >= 50 ? '#10b981' : '#ef4444',
  }))

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="page-title flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" aria-hidden />
            Institutional Gap Analysis
          </h1>
          <p className="page-description">
            AI-powered curriculum-industry mismatch analysis
          </p>
        </div>
        {curriculumGaps && (
          <div className="kpi-card px-5 py-3 text-center">
            <p className="text-2xl font-bold text-primary">
              {curriculumGaps.overall_readiness_pct}%
            </p>
            <p className="text-xs text-muted-foreground">Overall Readiness</p>
          </div>
        )}
      </div>

      {/* AI Insights banner */}
      {insights.length > 0 && (
        <div className="rounded-xl border border-yellow-500/30 bg-yellow-500/5 p-4 space-y-2">
          <p className="text-sm font-semibold flex items-center gap-2">
            <Lightbulb className="h-4 w-4 text-yellow-500" />
            AI Insights
          </p>
          {insights.map((insight, i) => (
            <p key={i} className="text-sm text-muted-foreground">• {insight}</p>
          ))}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 bg-secondary p-1 rounded-xl w-fit flex-wrap">
        {tabs.map(t => (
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

      {/* Curriculum Gaps */}
      {activeTab === 'curriculum' && (
        <div className="space-y-6">
          {/* Industry selector */}
          <div className="flex items-center gap-3">
            <label className="text-sm font-medium shrink-0" htmlFor="ga-industry">Target Industry:</label>
            <Select
              id="ga-industry"
              value={industry}
              onChange={e => setIndustry(e.target.value)}
              className="w-64"
            >
              {INDUSTRY_OPTIONS.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </Select>
          </div>

          {gapsLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-32 bg-secondary rounded-xl animate-pulse" />
              ))}
            </div>
          ) : (
            <>
              {/* Coverage bar chart */}
              <div className="bi-section">
                <div className="bi-section-header">
                  <p className="bi-section-title">Skill Coverage vs Industry Requirements</p>
                  <p className="text-xs text-muted-foreground">Green = ≥50% coverage, Red = gap</p>
                </div>
                <div className="p-4">
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={coverageData} margin={{ bottom: 30 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis
                        dataKey="skill"
                        tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                        angle={-30}
                        textAnchor="end"
                      />
                      <YAxis
                        domain={[0, 100]}
                        tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                        tickFormatter={v => `${v}%`}
                      />
                      <Tooltip
                        formatter={(v, _, props) => [`${v}%`, props.payload.fullSkill]}
                        contentStyle={{
                          background: 'hsl(var(--card))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="coverage" radius={[4, 4, 0, 0]}>
                        {coverageData.map((d, i) => (
                          <Cell key={i} fill={d.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Gap cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {gaps.map((gap, i) => <GapCard key={i} gap={gap} />)}
                {gaps.length === 0 && (
                  <div className="col-span-3 text-center py-12 text-muted-foreground">
                    <CheckCircle className="h-10 w-10 mx-auto mb-3 text-emerald-500" />
                    No significant gaps detected for this industry target.
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {/* Departments */}
      {activeTab === 'departments' && (
        <div className="space-y-6">
          {deptLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-36 bg-secondary rounded-xl animate-pulse" />
              ))}
            </div>
          ) : (
            <>
              {/* Comparison chart */}
              <div className="bi-section">
                <div className="bi-section-header">
                  <p className="bi-section-title">Department Comparison</p>
                </div>
                <div className="p-4">
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart
                      data={departments.map(d => ({
                        name: d.department,
                        avg: d.avg_problems_solved,
                        ready: d.placement_readiness_pct,
                      }))}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                      <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                      <Tooltip
                        contentStyle={{
                          background: 'hsl(var(--card))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="avg" name="Avg Problems" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="ready" name="Ready %" fill="#10b981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {departments.map((d, i) => <DeptCard key={i} dept={d} index={i} />)}
              </div>

              {deptComparison?.needs_attention?.length > 0 && (
                <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-4">
                  <p className="text-sm font-semibold text-red-500 mb-2">
                    ⚠️ Departments Needing Attention
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {deptComparison.needs_attention.map((d, i) => (
                      <span key={i} className="px-3 py-1 bg-red-500/10 text-red-500 text-sm rounded-full">
                        {d}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Trends */}
      {activeTab === 'trends' && (
        <div className="bi-section">
          <div className="bi-section-header">
            <p className="bi-section-title">Employability Trends (6 months)</p>
          </div>
          <div className="p-4">
            {trendsLoading ? (
              <div className="h-64 bg-secondary rounded-xl animate-pulse" />
            ) : trendData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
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
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                  <YAxis tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                  <Tooltip
                    contentStyle={{
                      background: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="problems_solved"
                    name="Problems Solved"
                    stroke="#3b82f6"
                    fill="url(#problemsGrad)"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="active_students"
                    name="Active Students"
                    stroke="#10b981"
                    fill="url(#activeGrad)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">
                Not enough data for trend analysis.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Training Plan */}
      {activeTab === 'training' && (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            AI-generated training recommendations based on identified skill gaps.
          </p>
          {(training || []).map((rec, i) => {
            const cfg = SEVERITY_CONFIG[rec.severity] || SEVERITY_CONFIG.medium
            return (
              <div key={i} className={cn('rounded-xl border p-5', cfg.bg)}>
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div>
                    <p className="font-semibold capitalize">{rec.skill}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{rec.training_type}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className={cn('text-xs font-medium px-2 py-1 rounded-full', cfg.bg, cfg.color)}>
                      {rec.severity}
                    </span>
                    <p className="text-xs text-muted-foreground mt-1">{rec.coverage_pct}% coverage</p>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                  <div>
                    <p className="text-xs text-muted-foreground">Duration</p>
                    <p className="font-medium">{rec.suggested_duration}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Format</p>
                    <p className="font-medium">{rec.suggested_format}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Expected Impact</p>
                    <p className="font-medium text-xs">{rec.expected_impact}</p>
                  </div>
                </div>
                {rec.resources && (
                  <p className="text-xs text-muted-foreground mt-3 italic">
                    📚 {rec.resources}
                  </p>
                )}
              </div>
            )
          })}
          {(!training || training.length === 0) && (
            <div className="text-center py-12 text-muted-foreground">
              <BookOpen className="h-10 w-10 mx-auto mb-3" />
              No training recommendations available yet.
            </div>
          )}
        </div>
      )}
    </div>
  )
}
