import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { portfolioApi } from '../services/portfolioApi'
import { useAuthStore } from '../stores/authStore'
import { Button } from '../components/ui/Button'
import EmptyState from '../components/ui/EmptyState'
import { usePageTitle } from '../hooks/usePageTitle'
import {
  User, MapPin, Globe, Github, Linkedin, Code2, Trophy, Flame,
  CheckCircle2, Settings, ExternalLink,
} from 'lucide-react'
import { cn } from '../utils/cn'

/* ─── Helpers ────────────────────────────────────────────── */
const DIFF_COLORS = {
  easy:   'text-emerald-600 dark:text-emerald-400',
  medium: 'text-amber-600 dark:text-amber-400',
  hard:   'text-red-600 dark:text-red-400',
}

function StatCard({ icon: Icon, label, value, sub }) {
  return (
    <div className="kpi-card flex flex-col gap-1.5">
      <div className="flex items-start justify-between">
        <p className="kpi-label">{label}</p>
        <div className="h-8 w-8 rounded-lg bg-secondary flex items-center justify-center shrink-0">
          <Icon className="h-4 w-4 text-muted-foreground" aria-hidden />
        </div>
      </div>
      <p className="kpi-value tabular-nums">{value ?? '—'}</p>
      {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
    </div>
  )
}

function ProgressRow({ label, value, total, colorClass }) {
  const pct = total ? Math.round((value / total) * 100) : 0
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-xs font-medium capitalize">{label}</span>
        <div className="flex items-center gap-2">
          <span className={cn('text-xs font-semibold tabular-nums', colorClass)}>{value}</span>
          <span className="text-xs text-muted-foreground">{pct}%</span>
        </div>
      </div>
      <div className="progress-bar">
        <div
          className="progress-fill"
          style={{
            width: `${pct}%`,
            background: colorClass.includes('emerald')
              ? '#10b981'
              : colorClass.includes('amber')
                ? '#f59e0b'
                : '#ef4444',
          }}
        />
      </div>
    </div>
  )
}

/* ─── Page skeleton ─────────────────────────────────────── */
function PortfolioSkeleton() {
  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      <div className="bi-section p-6">
        <div className="flex items-start gap-5">
          <div className="h-20 w-20 skeleton rounded-full shrink-0" />
          <div className="flex-1 space-y-3">
            <div className="h-6 skeleton rounded w-48" />
            <div className="h-4 skeleton rounded w-24" />
            <div className="h-4 skeleton rounded w-full max-w-xs" />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {[...Array(3)].map((_, i) => <div key={i} className="h-24 skeleton rounded-xl" />)}
      </div>
    </div>
  )
}

/* ─── Main page ──────────────────────────────────────────── */
export default function Portfolio({ isPublic = false }) {
  const { slug } = useParams()
  const { user } = useAuthStore()
  const [portfolio, setPortfolio] = useState(null)
  const [loading, setLoading]     = useState(true)
  const [error, setError]         = useState(null)

  usePageTitle(portfolio?.profile?.full_name
    ? `${portfolio.profile.full_name} — Portfolio`
    : 'Portfolio'
  )

  useEffect(() => {
    const target = isPublic ? slug : user?.username
    if (!target) { setLoading(false); return }

    setLoading(true)
    portfolioApi.getPublicPortfolio(target)
      .then(setPortfolio)
      .catch((err) => setError(err.response?.data?.detail ?? 'Portfolio not found'))
      .finally(() => setLoading(false))
  }, [slug, user, isPublic])

  if (loading) return <PortfolioSkeleton />

  if (error || !portfolio) {
    return (
      <div className="space-y-5 animate-fade-in">
        {!isPublic && (
          <div className="flex items-start justify-between gap-4 mb-2">
            <h1 className="page-title">My Portfolio</h1>
            <Link to="/settings">
              <Button size="sm" variant="outline">
                <Settings className="h-3.5 w-3.5" aria-hidden /> Settings
              </Button>
            </Link>
          </div>
        )}
        <div className="bi-section">
          <EmptyState
            icon={User}
            title={error ?? 'Portfolio not generated'}
            message={
              isPublic
                ? 'This portfolio may be private or the link may be incorrect.'
                : 'Go to Settings to create your profile and generate a shareable portfolio link.'
            }
            action={
              !isPublic && (
                <Link to="/settings">
                  <Button size="sm">Go to Settings</Button>
                </Link>
              )
            }
          />
        </div>
      </div>
    )
  }

  const { profile, analytics, platforms } = portfolio
  const total = analytics?.total_problems_solved ?? 0

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      {/* ── Profile header ── */}
      <div className="bi-section p-6">
        <div className="flex flex-col sm:flex-row items-start gap-5">
          {/* Avatar */}
          {profile.avatar_url ? (
            <img
              src={profile.avatar_url}
              alt={`${profile.full_name ?? profile.username}'s avatar`}
              className="h-20 w-20 rounded-full object-cover ring-2 ring-border shrink-0"
            />
          ) : (
            <div className="h-20 w-20 rounded-full bg-primary/8 flex items-center justify-center ring-2 ring-border shrink-0" aria-hidden>
              <span className="text-2xl font-bold text-primary">
                {(profile.full_name?.[0] ?? profile.username?.[0] ?? 'U').toUpperCase()}
              </span>
            </div>
          )}

          {/* Info */}
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-bold tracking-tight">
              {profile.full_name ?? profile.username}
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">@{profile.username}</p>

            {profile.bio && (
              <p className="mt-2.5 text-sm text-foreground/80 leading-relaxed max-w-xl">
                {profile.bio}
              </p>
            )}

            {/* Links */}
            <div className="flex flex-wrap gap-4 mt-4 text-sm text-muted-foreground">
              {profile.location && (
                <span className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  {profile.location}
                </span>
              )}
              {profile.website && (
                <a
                  href={profile.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 hover:text-primary transition-colors"
                >
                  <Globe className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  Website
                </a>
              )}
              {profile.github_username && (
                <a
                  href={`https://github.com/${profile.github_username}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 hover:text-primary transition-colors"
                >
                  <Github className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  GitHub
                </a>
              )}
              {profile.linkedin_url && (
                <a
                  href={profile.linkedin_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 hover:text-primary transition-colors"
                >
                  <Linkedin className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  LinkedIn
                </a>
              )}
            </div>
          </div>

          {/* Own portfolio — settings shortcut */}
          {!isPublic && (
            <Link to="/settings" className="shrink-0">
              <Button variant="outline" size="sm">
                <Settings className="h-3.5 w-3.5" aria-hidden />
                Edit Profile
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* ── Stats ── */}
      {analytics && (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          <StatCard
            icon={Code2}
            label="Total Solved"
            value={total}
            sub={`Easy: ${analytics.easy_solved ?? 0} · Medium: ${analytics.medium_solved ?? 0} · Hard: ${analytics.hard_solved ?? 0}`}
          />
          <StatCard
            icon={Flame}
            label="Current Streak"
            value={`${analytics.current_streak ?? 0}d`}
            sub="days in a row"
          />
          <StatCard
            icon={Trophy}
            label="Longest Streak"
            value={`${analytics.longest_streak ?? 0}d`}
            sub="personal best"
          />
        </div>
      )}

      {/* ── Difficulty + Platform split ── */}
      {analytics && (
        <div className="grid md:grid-cols-2 gap-5">
          {/* Difficulty breakdown */}
          <div className="bi-section">
            <div className="bi-section-header">
              <p className="bi-section-title">Difficulty Breakdown</p>
              <span className="text-xs text-muted-foreground tabular-nums">{total} total</span>
            </div>
            <div className="p-5 space-y-4">
              <ProgressRow label="Easy"   value={analytics.easy_solved   ?? 0} total={total} colorClass={DIFF_COLORS.easy}   />
              <ProgressRow label="Medium" value={analytics.medium_solved ?? 0} total={total} colorClass={DIFF_COLORS.medium} />
              <ProgressRow label="Hard"   value={analytics.hard_solved   ?? 0} total={total} colorClass={DIFF_COLORS.hard}   />
            </div>
          </div>

          {/* Platform distribution */}
          {analytics.platform_distribution && Object.keys(analytics.platform_distribution).length > 0 && (
            <div className="bi-section">
              <div className="bi-section-header">
                <p className="bi-section-title">Platform Distribution</p>
              </div>
              <div className="p-5 space-y-4">
                {Object.entries(analytics.platform_distribution)
                  .sort(([, a], [, b]) => b - a)
                  .map(([name, count]) => (
                    <ProgressRow
                      key={name}
                      label={name}
                      value={count}
                      total={total}
                      colorClass="text-primary"
                    />
                  ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Connected platforms ── */}
      {platforms?.length > 0 && (
        <div className="bi-section">
          <div className="bi-section-header">
            <p className="bi-section-title">Connected Platforms</p>
            <span className="text-xs text-muted-foreground">{platforms.length} connected</span>
          </div>
          <div className="p-5 grid sm:grid-cols-2 gap-3">
            {platforms.map((p, i) => (
              <div
                key={i}
                className="flex items-center justify-between p-3.5 rounded-lg border border-border bg-secondary/30"
              >
                <div>
                  <p className="text-sm font-semibold capitalize">{p.name}</p>
                  <p className="text-xs text-muted-foreground">@{p.username}</p>
                </div>
                {p.last_synced && (
                  <div className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-3 w-3" aria-hidden />
                    {new Date(p.last_synced).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Top topics ── */}
      {analytics?.topic_distribution && Object.keys(analytics.topic_distribution).length > 0 && (
        <div className="bi-section">
          <div className="bi-section-header">
            <p className="bi-section-title">Top Topics</p>
          </div>
          <div className="p-5">
            <div className="flex flex-wrap gap-2">
              {Object.entries(analytics.topic_distribution)
                .sort(([, a], [, b]) => b - a)
                .slice(0, 20)
                .map(([topic, count]) => (
                  <span
                    key={topic}
                    className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full bg-secondary text-secondary-foreground"
                  >
                    {topic.replace(/-/g, ' ')}
                    <span className="tabular-nums text-muted-foreground">{count}</span>
                  </span>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
