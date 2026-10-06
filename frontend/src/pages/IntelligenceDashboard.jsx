import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { intelligenceApi } from '../services/intelligenceApi'
import { usePageTitle } from '../hooks/usePageTitle'
import {
  Brain, Target, TrendingUp, Zap, Star, AlertCircle,
  CheckCircle, ArrowRight, Github, Code2, Trophy, Activity,
  BookOpen, Lightbulb, ChevronRight, BarChart3
} from 'lucide-react'
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell,
  LineChart, Line, AreaChart, Area
} from 'recharts'
import { cn } from '../utils/cn'

const TIER_COLORS = {
  Expert: 'text-purple-500',
  Advanced: 'text-blue-500',
  Intermediate: 'text-green-500',
  Novice: 'text-yellow-500',
  Beginner: 'text-gray-500',
}

const TIER_BG = {
  Expert: 'bg-purple-500/10 border-purple-500/30',
  Advanced: 'bg-blue-500/10 border-blue-500/30',
  Intermediate: 'bg-green-500/10 border-green-500/30',
  Novice: 'bg-yellow-500/10 border-yellow-500/30',
  Beginner: 'bg-gray-500/10 border-gray-500/30',
}

const PLACEMENT_COLORS = {
  'Placement Ready': 'text-emerald-500',
  Moderate: 'text-yellow-500',
  Developing: 'text-orange-500',
  Beginner: 'text-red-500',
}

function ScoreRing({ score, label, color = '#3b82f6', size = 100 }) {
  const radius = (size - 16) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (score / 100) * circumference

  return (
    <div className="flex flex-col items-center gap-2">
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none" stroke="hsl(var(--border))" strokeWidth={8}
        />
        <circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none" stroke={color} strokeWidth={8}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.8s ease' }}
        />
      </svg>
      <div className="text-center -mt-[calc(50px+8px)] mb-[calc(50px-8px)]">
        <p className="text-xl font-bold">{Math.round(score)}</p>
      </div>
      <p className="text-xs text-muted-foreground text-center">{label}</p>
    </div>
  )
}

function SkillBar({ skill, score, max = 100 }) {
  const pct = Math.round((score / max) * 100)
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-muted-foreground w-28 truncate capitalize">{skill}</span>
      <div className="flex-1 h-2 bg-secondary rounded-full overflow-hidden">
        <div
          className="h-full bg-primary rounded-full transition-all duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-xs font-medium w-8 text-right">{pct}</span>
    </div>
  )
}

function RecommendationCard({ rec }) {
  const icons = {
    volume: BookOpen,
    difficulty: Target,
    consistency: Activity,
    diversity: BarChart3,
    contests: Trophy,
    onboarding: Lightbulb,
  }
  const Icon = icons[rec.type] || Lightbulb
  const priorityColor = {
    high: 'border-red-500/40 bg-red-500/5',
    medium: 'border-yellow-500/40 bg-yellow-500/5',
    low: 'border-blue-500/40 bg-blue-500/5',
  }[rec.priority] || 'border-border'

  return (
    <div className={cn('rounded-xl border p-4 flex gap-3', priorityColor)}>
      <Icon className="h-5 w-5 mt-0.5 shrink-0 text-muted-foreground" />
      <div className="flex-1 min-w-0">
        <p className="text-sm">{rec.message}</p>
        <button className="mt-2 text-xs text-primary flex items-center gap-1 hover:underline">
          {rec.action} <ArrowRight className="h-3 w-3" />
        </button>
      </div>
      <span className={cn(
        'text-xs px-2 py-0.5 rounded-full h-fit shrink-0',
        rec.priority === 'high' ? 'bg-red-500/20 text-red-500' :
        rec.priority === 'medium' ? 'bg-yellow-500/20 text-yellow-500' :
        'bg-blue-500/20 text-blue-500'
      )}>
        {rec.priority}
      </span>
    </div>
  )
}

export default function IntelligenceDashboard() {
  const [activeTab, setActiveTab] = useState('overview')
  usePageTitle('My Intelligence')

  const { data: profile, isLoading } = useQuery({
    queryKey: ['intelligence-profile'],
    queryFn: intelligenceApi.getMyProfile,
    staleTime: 300000,
  })

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 bg-secondary rounded w-64" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-32 bg-secondary rounded-xl" />
          ))}
        </div>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <Brain className="h-12 w-12 text-muted-foreground" />
        <p className="text-muted-foreground">Connect your platforms to generate your intelligence profile.</p>
      </div>
    )
  }

  const scores = profile.scores || {}
  const skillProfile = profile.skill_profile || {}
  const pr = profile.placement_readiness || {}
  const trends = profile.performance_trends || []
  const recs = profile.recommendations || []
  const topSkills = skillProfile.top_skills || []
  const breakdown = profile.employability_breakdown || {}

  // Radar chart data
  const radarData = Object.entries(breakdown).map(([key, val]) => ({
    subject: key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
    score: val,
    fullMark: 100,
  }))

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Brain },
    { id: 'skills', label: 'Skills', icon: Code2 },
    { id: 'placement', label: 'Placement', icon: Target },
    { id: 'trends', label: 'Trends', icon: TrendingUp },
  ]

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Brain className="h-6 w-6 text-primary" />
            Intelligence Profile
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Your AI-powered employability and skill intelligence
          </p>
        </div>
        <div className={cn(
          'px-4 py-2 rounded-xl border text-sm font-semibold',
          TIER_BG[skillProfile.tier] || 'bg-secondary border-border'
        )}>
          <span className={TIER_COLORS[skillProfile.tier] || 'text-foreground'}>
            {skillProfile.tier || 'Beginner'}
          </span>
          <span className="text-muted-foreground ml-1">Developer</span>
        </div>
      </div>

      {/* Score rings */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Employability', score: scores.employability_score || 0, color: '#3b82f6' },
          { label: 'Placement Readiness', score: scores.placement_readiness_score || 0, color: '#10b981' },
          { label: 'Consistency', score: scores.consistency_score || 0, color: '#f59e0b' },
          { label: 'Developer Maturity', score: scores.developer_maturity_score || 0, color: '#8b5cf6' },
        ].map(s => (
          <div key={s.label} className="kpi-card flex flex-col items-center py-6">
            <ScoreRing score={s.score} label={s.label} color={s.color} />
          </div>
        ))}
      </div>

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

      {/* Overview tab */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Radar chart */}
          <div className="bi-section lg:col-span-2">
            <div className="bi-section-header">
              <p className="bi-section-title">Employability Breakdown</p>
            </div>
            <div className="p-4">
              <ResponsiveContainer width="100%" height={280}>
                <RadarChart data={radarData}>
                  <PolarGrid stroke="hsl(var(--border))" />
                  <PolarAngleAxis
                    dataKey="subject"
                    tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                  />
                  <Radar
                    name="Score"
                    dataKey="score"
                    stroke="#3b82f6"
                    fill="#3b82f6"
                    fillOpacity={0.2}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Recommendations */}
          <div className="space-y-3">
            <h3 className="font-semibold text-sm flex items-center gap-2">
              <Lightbulb className="h-4 w-4 text-yellow-500" />
              AI Recommendations
            </h3>
            {recs.length > 0 ? (
              recs.map((rec, i) => <RecommendationCard key={i} rec={rec} />)
            ) : (
              <div className="text-sm text-muted-foreground p-4 bg-secondary rounded-xl">
                Great work! No critical recommendations at this time.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Skills tab */}
      {activeTab === 'skills' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bi-section">
            <div className="bi-section-header">
              <p className="bi-section-title">Top Skills</p>
            </div>
            <div className="p-4 space-y-3">
              {topSkills.length > 0 ? (
                topSkills.map((s, i) => (
                  <SkillBar key={i} skill={s.skill} score={s.score} />
                ))
              ) : (
                <p className="text-sm text-muted-foreground">
                  Solve more problems to build your skill profile.
                </p>
              )}
            </div>
          </div>

          <div className="bi-section">
            <div className="bi-section-header">
              <p className="bi-section-title">Problem Distribution</p>
            </div>
            <div className="p-4">
              <ResponsiveContainer width="100%" height={220}>
                <BarChart
                  data={[
                    { name: 'Easy', count: skillProfile.easy || 0, fill: '#10b981' },
                    { name: 'Medium', count: skillProfile.medium || 0, fill: '#f59e0b' },
                    { name: 'Hard', count: skillProfile.hard || 0, fill: '#ef4444' },
                  ]}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                  <YAxis tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                  <Tooltip
                    contentStyle={{
                      background: 'hsl(var(--card))',
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {[
                      { fill: '#10b981' },
                      { fill: '#f59e0b' },
                      { fill: '#ef4444' },
                    ].map((entry, i) => (
                      <Cell key={i} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Placement tab */}
      {activeTab === 'placement' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Placement status */}
          <div className="bi-section">
            <div className="bi-section-header">
              <p className="bi-section-title">Placement Readiness</p>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground text-sm">Status</span>
                <span className={cn(
                  'font-semibold',
                  PLACEMENT_COLORS[pr.tier] || 'text-foreground'
                )}>
                  {pr.tier || 'N/A'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground text-sm">Score</span>
                <span className="font-bold text-lg">{Math.round(pr.score || 0)}/100</span>
              </div>
              <div className="h-2 bg-secondary rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full transition-all"
                  style={{ width: `${pr.score || 0}%` }}
                />
              </div>

              {pr.problems_needed > 0 && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground bg-secondary rounded-lg p-3">
                  <AlertCircle className="h-4 w-4 text-yellow-500 shrink-0" />
                  Solve {pr.problems_needed} more problems to reach Placement Ready
                </div>
              )}

              {pr.strengths?.length > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground mb-2">Strengths</p>
                  <div className="flex flex-wrap gap-2">
                    {pr.strengths.map((s, i) => (
                      <span key={i} className="px-2 py-1 bg-green-500/10 text-green-600 text-xs rounded-full capitalize">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {pr.missing_skills?.length > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground mb-2">Missing Skills</p>
                  <div className="flex flex-wrap gap-2">
                    {pr.missing_skills.map((s, i) => (
                      <span key={i} className="px-2 py-1 bg-red-500/10 text-red-500 text-xs rounded-full capitalize">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Platform summary */}
          <div className="bi-section">
            <div className="bi-section-header">
              <p className="bi-section-title">Platform Summary</p>
            </div>
            <div className="p-4 space-y-3">
              {(profile.platform_summary || []).map((p, i) => (
                <div key={i} className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                  <div>
                    <p className="font-medium text-sm capitalize">{p.platform}</p>
                    <p className="text-xs text-muted-foreground">@{p.username}</p>
                  </div>
                  <div className="text-right">
                    {p.profile_stats?.total_solved != null && (
                      <p className="text-sm font-semibold">{p.profile_stats.total_solved} solved</p>
                    )}
                    {p.is_verified ? (
                      <span className="text-xs text-green-500 flex items-center gap-1 justify-end">
                        <CheckCircle className="h-3 w-3" /> Verified
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">Unverified</span>
                    )}
                  </div>
                </div>
              ))}
              {(!profile.platform_summary || profile.platform_summary.length === 0) && (
                <p className="text-sm text-muted-foreground">No platforms connected.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Trends tab */}
      {activeTab === 'trends' && (
        <div className="bi-section">
          <div className="bi-section-header">
            <p className="bi-section-title">Monthly Problem-Solving Trend</p>
          </div>
          <div className="p-4">
            {trends.length > 0 ? (
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={trends}>
                  <defs>
                    <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }}
                  />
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
                    fill="url(#trendGrad)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">
                Not enough data to show trends yet.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
