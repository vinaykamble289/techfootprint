import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { analyticsApi } from '../services/analyticsApi'
import { Button } from '../components/ui/Button'
import KPICard from '../components/ui/KPICard'
import PageHeader from '../components/ui/PageHeader'
import EmptyState from '../components/ui/EmptyState'
import { usePageTitle } from '../hooks/usePageTitle'
import toast from 'react-hot-toast'
import {
  BarChart3, TrendingUp, Calendar, RefreshCw,
  Code2, Layers, Hash, Clock,
} from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell,
} from 'recharts'

const DIFF_COLORS = {
  Easy:   { bar: '#10b981', bg: 'bg-emerald-50 dark:bg-emerald-900/20', text: 'text-emerald-700 dark:text-emerald-300' },
  Medium: { bar: '#f59e0b', bg: 'bg-amber-50 dark:bg-amber-900/20',     text: 'text-amber-700 dark:text-amber-300' },
  Hard:   { bar: '#ef4444', bg: 'bg-red-50 dark:bg-red-900/20',         text: 'text-red-700 dark:text-red-300' },
}

const CHART_COLORS = ['#3b82f6','#10b981','#f59e0b','#8b5cf6','#ef4444','#14b8a6','#f97316','#06b6d4']

/* Shared tooltip styles */
const tooltipStyle = {
  background: 'hsl(var(--card))',
  border: '1px solid hsl(var(--border))',
  borderRadius: '8px',
  fontSize: '12px',
  boxShadow: 'var(--shadow-md)',
}

/* Progress bar row used in difficulty + platform sections */
function ProgressRow({ label, value, total, color, barColor, className = '' }) {
  const pct = total ? Math.round((value / total) * 100) : 0
  return (
    <div className={className}>
      <div className="flex items-center justify-between mb-1.5">
        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${color}`}>{label}</span>
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold tabular-nums">{value}</span>
          <span className="text-xs text-muted-foreground tabular-nums">{pct}%</span>
        </div>
      </div>
      <div className="progress-bar">
        <div
          className="progress-fill"
          style={{ width: `${pct}%`, background: barColor }}
        />
      </div>
    </div>
  )
}

export default function Analytics() {
  const queryClient = useQueryClient()
  usePageTitle('Analytics')

  const { data: analytics, isLoading } = useQuery({
    queryKey: ['analytics'],
    queryFn: analyticsApi.getAnalytics,
  })

  const recalcMutation = useMutation({
    mutationFn: analyticsApi.recalculateAnalytics,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['analytics'] })
      toast.success('Analytics refreshed')
    },
    onError: () => toast.error('Failed to refresh analytics'),
  })

  const total = analytics?.total_problems_solved ?? 0

  /* Topic chart data */
  const topicData = analytics?.topic_distribution
    ? Object.entries(analytics.topic_distribution)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 12)
        .map(([topic, count], i) => ({
          topic: topic.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
          count,
          fill: CHART_COLORS[i % CHART_COLORS.length],
        }))
    : []

  /* Platform chart data */
  const platformData = analytics?.platform_distribution
    ? Object.entries(analytics.platform_distribution)
        .sort(([, a], [, b]) => b - a)
        .map(([platform, count], i) => ({
          platform: platform.charAt(0).toUpperCase() + platform.slice(1),
          count,
          fill: CHART_COLORS[i % CHART_COLORS.length],
        }))
    : []

  if (isLoading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <PageHeader
          title="Analytics"
          description="Deep dive into your coding statistics"
        />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <KPICard key={i} loading />)}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="bi-section">
              <div className="bi-section-header">
                <div className="h-4 w-32 skeleton rounded" />
              </div>
              <div className="p-5 space-y-3">
                {[...Array(3)].map((_, j) => (
                  <div key={j} className="h-8 skeleton rounded" />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Analytics"
        description="A complete picture of your coding progress across all platforms"
      >
        <Button
          variant="outline"
          size="sm"
          onClick={() => recalcMutation.mutate()}
          disabled={recalcMutation.isPending}
          aria-label="Refresh analytics data"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${recalcMutation.isPending ? 'animate-spin' : ''}`} aria-hidden />
          {recalcMutation.isPending ? 'Refreshing…' : 'Refresh'}
        </Button>
      </PageHeader>

      {!analytics ? (
        <EmptyState
          icon={BarChart3}
          title="No analytics yet"
          message="Connect your coding platforms and solve some problems to see your stats here."
        />
      ) : (
        <>
          {/* KPI Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KPICard
              title="Total Solved"
              value={total}
              subtitle="across all platforms"
              icon={Code2}
              color="blue"
            />
            <KPICard
              title="Current Streak"
              value={`${analytics.current_streak ?? 0}d`}
              subtitle="days in a row"
              icon={TrendingUp}
              color="amber"
            />
            <KPICard
              title="Longest Streak"
              value={`${analytics.longest_streak ?? 0}d`}
              subtitle="personal best"
              icon={Calendar}
              color="green"
            />
            <KPICard
              title="Last Updated"
              value={analytics.last_calculated_at
                ? new Date(analytics.last_calculated_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
                : '—'
              }
              subtitle={analytics.last_calculated_at
                ? new Date(analytics.last_calculated_at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
                : 'Never'
              }
              icon={Clock}
              color="purple"
            />
          </div>

          {/* Difficulty + Platform */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Difficulty breakdown */}
            <div className="bi-section">
              <div className="bi-section-header">
                <p className="bi-section-title">Difficulty Breakdown</p>
                <span className="text-xs text-muted-foreground tabular-nums">{total} total</span>
              </div>
              <div className="p-5 space-y-4">
                {[
                  { label: 'Easy',   value: analytics.easy_solved   ?? 0, ...DIFF_COLORS.Easy },
                  { label: 'Medium', value: analytics.medium_solved ?? 0, ...DIFF_COLORS.Medium },
                  { label: 'Hard',   value: analytics.hard_solved   ?? 0, ...DIFF_COLORS.Hard },
                ].map(({ label, value, bg, text, bar }) => (
                  <ProgressRow
                    key={label}
                    label={label}
                    value={value}
                    total={total}
                    color={`${bg} ${text}`}
                    barColor={bar}
                  />
                ))}
              </div>
            </div>

            {/* Platform breakdown */}
            <div className="bi-section">
              <div className="bi-section-header">
                <p className="bi-section-title">Platform Distribution</p>
              </div>
              <div className="p-5">
                {platformData.length === 0 ? (
                  <EmptyState
                    icon={Layers}
                    title="No platform data"
                    message="Connect a coding platform to see your distribution."
                    className="py-8"
                  />
                ) : (
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={platformData} margin={{ top: 4, right: 4, bottom: 20, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                      <XAxis
                        dataKey="platform"
                        tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                        angle={-30}
                        textAnchor="end"
                        interval={0}
                      />
                      <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} allowDecimals={false} />
                      <Tooltip
                        contentStyle={tooltipStyle}
                        formatter={(v) => [v, 'Problems']}
                      />
                      <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                        {platformData.map((d, i) => (
                          <Cell key={i} fill={d.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>

          {/* Topic distribution */}
          {topicData.length > 0 && (
            <div className="bi-section">
              <div className="bi-section-header">
                <p className="bi-section-title">Topic Distribution</p>
                <span className="text-xs text-muted-foreground">Top 12 topics</span>
              </div>
              <div className="p-5">
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={topicData} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} allowDecimals={false} />
                    <YAxis
                      type="category"
                      dataKey="topic"
                      width={120}
                      tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                    />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(v) => [v, 'Problems']}
                    />
                    <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                      {topicData.map((d, i) => (
                        <Cell key={i} fill={d.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
