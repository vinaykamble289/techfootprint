import { useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { intelligenceApi } from '../services/intelligenceApi'
import { useAuthStore } from '../stores/authStore'
import { usePageTitle } from '../hooks/usePageTitle'
import { Input } from '../components/ui/Input'
import {
  Github, Search, Star, GitFork, Code2, Activity,
  TrendingUp, Shield, Zap, Users, AlertCircle, ExternalLink
} from 'lucide-react'
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell
} from 'recharts'
import { cn } from '../utils/cn'

const SCORE_COLOR = (score) => {
  if (score >= 75) return '#10b981'
  if (score >= 50) return '#3b82f6'
  if (score >= 25) return '#f59e0b'
  return '#ef4444'
}

function ScoreBar({ label, score, icon: Icon }) {
  return (
    <div className="flex items-center gap-3">
      <Icon className="h-4 w-4 text-muted-foreground shrink-0" />
      <span className="text-sm text-muted-foreground w-40 shrink-0">{label}</span>
      <div className="flex-1 h-2 bg-secondary rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${score}%`, background: SCORE_COLOR(score) }}
        />
      </div>
      <span className="text-sm font-semibold w-10 text-right">{Math.round(score)}</span>
    </div>
  )
}

function RepoCard({ repo }) {
  return (
    <a
      href={repo.url}
      target="_blank"
      rel="noopener noreferrer"
      className="block p-4 bg-secondary rounded-xl hover:bg-secondary/80 transition-colors group"
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <p className="font-medium text-sm group-hover:text-primary transition-colors truncate">
          {repo.name}
        </p>
        <ExternalLink className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-0.5" />
      </div>
      {repo.description && (
        <p className="text-xs text-muted-foreground mb-3 line-clamp-2">{repo.description}</p>
      )}
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        {repo.language && (
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-primary" />
            {repo.language}
          </span>
        )}
        <span className="flex items-center gap-1">
          <Star className="h-3 w-3" /> {repo.stars}
        </span>
        <span className="flex items-center gap-1">
          <GitFork className="h-3 w-3" /> {repo.forks}
        </span>
      </div>
      {repo.topics?.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2">
          {repo.topics.slice(0, 3).map((t, i) => (
            <span key={i} className="px-1.5 py-0.5 bg-primary/10 text-primary text-xs rounded">
              {t}
            </span>
          ))}
        </div>
      )}
    </a>
  )
}

export default function GitHubIntelligence() {
  const { user } = useAuthStore()
  const [username, setUsername] = useState('')
  const [searched, setSearched] = useState('')
  usePageTitle('GitHub Analysis')

  // Auto-load the current user's connected GitHub account on mount
  const { data: autoData, isLoading: autoLoading, error: autoError } = useQuery({
    queryKey: ['my-github-analysis'],
    queryFn: intelligenceApi.getMyGitHub,   // uses /student/me/github → PlatformAccount
    staleTime: 600000,
    retry: false,                            // don't retry 404 (no account connected)
    enabled: !searched,
  })

  const mutation = useMutation({
    mutationFn: (uname) => intelligenceApi.analyzeGitHub(uname),
  })

  const data = searched ? mutation.data : autoData
  const isLoading = searched ? mutation.isPending : autoLoading

  const handleSearch = (e) => {
    e.preventDefault()
    if (!username.trim()) return
    setSearched(username.trim())
    mutation.mutate(username.trim())
  }

  const maturity = data?.developer_maturity || {}
  const engScores = data?.engineering_scores || {}
  const contribution = data?.contribution_analysis || {}
  const repoAnalysis = data?.repository_analysis || {}
  const techStack = data?.tech_stack || []
  const topRepos = data?.top_repositories || []
  const profile = data?.profile || {}

  const radarData = [
    { subject: 'Code Quality', score: engScores.code_quality_score || 0 },
    { subject: 'Collaboration', score: engScores.collaboration_score || 0 },
    { subject: 'Innovation', score: engScores.innovation_score || 0 },
    { subject: 'Prod Readiness', score: engScores.production_readiness_score || 0 },
    { subject: 'Discipline', score: engScores.engineering_discipline_score || 0 },
  ]

  const langData = Object.entries(repoAnalysis.languages || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([lang, count]) => ({ lang, count }))

  const LANG_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ef4444', '#14b8a6']

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Github className="h-6 w-6" />
          GitHub Developer Intelligence
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          Deep analysis of GitHub activity, code quality, and engineering maturity
        </p>
      </div>

      {/* Search */}
      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="relative flex-1 max-w-sm">
          <Github className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" aria-hidden />
          <Input
            value={username}
            onChange={e => setUsername(e.target.value)}
            placeholder={autoData ? `@${autoData.username} · Search another…` : 'Search any GitHub username…'}
            className="pl-9"
            aria-label="GitHub username to analyze"
          />
        </div>
        <button
          type="submit"
          disabled={!username.trim() || mutation.isPending}
          className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-5 py-2 rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors active:scale-[0.98]"
        >
          <Search className="h-3.5 w-3.5" aria-hidden />
          Analyze
        </button>
      </form>

      {/* Loading */}
      {isLoading && (
        <div className="space-y-4 animate-pulse">
          <div className="h-32 bg-secondary rounded-xl" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => <div key={i} className="h-24 bg-secondary rounded-xl" />)}
          </div>
        </div>
      )}

      {/* Error */}
      {mutation.isError && (
        <div className="flex items-center gap-2 p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-sm text-red-500">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {mutation.error?.response?.data?.detail || 'Failed to analyze GitHub profile. Check the username and try again.'}
        </div>
      )}

      {/* Results */}
      {data && !data.error && (
        <>
          {/* Profile header */}
          <div className="bi-section p-6">
            <div className="flex items-start gap-4">
              {profile.avatar_url && (
                <img
                  src={profile.avatar_url}
                  alt={data.username}
                  className="h-16 w-16 rounded-full border-2 border-border"
                />
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 flex-wrap">
                  <h2 className="font-bold text-lg">{profile.name || data.username}</h2>
                  <a
                    href={`https://github.com/${data.username}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-primary flex items-center gap-1 hover:underline"
                  >
                    @{data.username} <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                {profile.bio && (
                  <p className="text-sm text-muted-foreground mt-1">{profile.bio}</p>
                )}
                <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                  <span>{profile.public_repos} repos</span>
                  <span>{profile.followers} followers</span>
                  <span>{profile.following} following</span>
                </div>
              </div>
              <div className="text-center shrink-0">
                <p
                  className="text-3xl font-bold"
                  style={{ color: SCORE_COLOR(maturity.score || 0) }}
                >
                  {Math.round(maturity.score || 0)}
                </p>
                <p className="text-xs text-muted-foreground">Maturity Score</p>
                <p className="text-sm font-medium mt-1">{maturity.level || 'N/A'}</p>
              </div>
            </div>
          </div>

          {/* KPI cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Commits', value: contribution.commit_count || 0, icon: Activity, color: 'blue' },
              { label: 'Pull Requests', value: contribution.pr_count || 0, icon: GitFork, color: 'green' },
              { label: 'Original Repos', value: repoAnalysis.original_repos || 0, icon: Code2, color: 'purple' },
              { label: 'Total Stars', value: repoAnalysis.total_stars || 0, icon: Star, color: 'amber' },
            ].map(kpi => (
              <div key={kpi.label} className="kpi-card text-center py-5">
                <kpi.icon className={cn(
                  'h-5 w-5 mx-auto mb-2',
                  kpi.color === 'blue' ? 'text-blue-500' :
                  kpi.color === 'green' ? 'text-green-500' :
                  kpi.color === 'purple' ? 'text-purple-500' : 'text-amber-500'
                )} />
                <p className="text-2xl font-bold">{kpi.value}</p>
                <p className="text-xs text-muted-foreground">{kpi.label}</p>
              </div>
            ))}
          </div>

          {/* Engineering scores + radar */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bi-section">
              <div className="bi-section-header">
                <p className="bi-section-title">Engineering Scores</p>
              </div>
              <div className="p-5 space-y-4">
                <ScoreBar label="Code Quality" score={engScores.code_quality_score || 0} icon={Shield} />
                <ScoreBar label="Collaboration" score={engScores.collaboration_score || 0} icon={Users} />
                <ScoreBar label="Innovation" score={engScores.innovation_score || 0} icon={Zap} />
                <ScoreBar label="Prod Readiness" score={engScores.production_readiness_score || 0} icon={TrendingUp} />
                <ScoreBar label="Discipline" score={engScores.engineering_discipline_score || 0} icon={Activity} />
              </div>
            </div>

            <div className="bi-section">
              <div className="bi-section-header">
                <p className="bi-section-title">Engineering Radar</p>
              </div>
              <div className="p-4">
                <ResponsiveContainer width="100%" height={240}>
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="hsl(var(--border))" />
                    <PolarAngleAxis
                      dataKey="subject"
                      tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                    />
                    <Radar
                      dataKey="score"
                      stroke="#3b82f6"
                      fill="#3b82f6"
                      fillOpacity={0.2}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Tech stack + languages */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Tech stack */}
            <div className="bi-section">
              <div className="bi-section-header">
                <p className="bi-section-title">Tech Stack</p>
              </div>
              <div className="p-4">
                {techStack.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {techStack.map((tech, i) => (
                      <span
                        key={i}
                        className="px-3 py-1.5 bg-secondary rounded-full text-sm font-medium"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No tech stack detected.</p>
                )}
              </div>
            </div>

            {/* Language distribution */}
            <div className="bi-section">
              <div className="bi-section-header">
                <p className="bi-section-title">Language Distribution</p>
              </div>
              <div className="p-4">
                {langData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={180}>
                    <BarChart data={langData} layout="vertical">
                      <XAxis type="number" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                      <YAxis
                        dataKey="lang"
                        type="category"
                        tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
                        width={80}
                      />
                      <Tooltip
                        contentStyle={{
                          background: 'hsl(var(--card))',
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="count" name="Repos" radius={[0, 4, 4, 0]}>
                        {langData.map((_, i) => (
                          <Cell key={i} fill={LANG_COLORS[i % LANG_COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="text-sm text-muted-foreground">No language data available.</p>
                )}
              </div>
            </div>
          </div>

          {/* Top repositories */}
          {topRepos.length > 0 && (
            <div className="bi-section">
              <div className="bi-section-header">
                <p className="bi-section-title">Top Repositories</p>
              </div>
              <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {topRepos.map((repo, i) => <RepoCard key={i} repo={repo} />)}
              </div>
            </div>
          )}
        </>
      )}

      {/* No GitHub connected */}
      {!data && !isLoading && !autoError && (
        <div className="flex flex-col items-center justify-center h-48 gap-3 text-muted-foreground">
          <Github className="h-12 w-12" />
          <p className="text-sm">Enter a GitHub username above to analyze developer intelligence.</p>
        </div>
      )}

      {/* No connected account */}
      {!data && !isLoading && autoError && !searched && (
        <div className="flex flex-col items-center justify-center h-48 gap-3 text-muted-foreground border border-dashed border-border rounded-xl">
          <Github className="h-12 w-12" />
          <p className="text-sm font-medium">No GitHub account connected</p>
          <p className="text-xs text-center max-w-xs">
            Go to <strong>Platforms</strong> and connect your GitHub account for automatic analysis,
            or search any username above.
          </p>
        </div>
      )}
    </div>
  )
}
