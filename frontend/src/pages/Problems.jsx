import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { platformApi } from '../services/platformApi'
import { Button } from '../components/ui/Button'
import PageHeader from '../components/ui/PageHeader'
import EmptyState from '../components/ui/EmptyState'
import { usePageTitle } from '../hooks/usePageTitle'
import { FileCode, Calendar, Tag, Eye, Link as LinkIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '../utils/cn'

/* ─── Difficulty badge ──────────────────────────────────── */
const DIFF_MAP = {
  easy:   'diff-easy',
  medium: 'diff-medium',
  hard:   'diff-hard',
}

function DiffBadge({ difficulty }) {
  const key = difficulty?.toLowerCase()
  return (
    <span className={cn(
      'text-[10px] font-semibold px-1.5 py-0.5 rounded-full capitalize',
      DIFF_MAP[key] ?? 'bg-secondary text-secondary-foreground',
    )}>
      {difficulty ?? '—'}
    </span>
  )
}

/* ─── Problem row ────────────────────────────────────────── */
function ProblemRow({ problem, onView }) {
  const date = problem.solved_at
    ? new Date(problem.solved_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
    : null

  return (
    <div className="flex items-start justify-between px-5 py-4 hover:bg-secondary/30 transition-colors gap-4">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap mb-1.5">
          <p className="text-sm font-semibold truncate">{problem.problem_title}</p>
          <DiffBadge difficulty={problem.difficulty} />
          <span className="text-xs text-muted-foreground capitalize">{problem.platform?.platform_name}</span>
        </div>

        <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
          {date && (
            <span className="flex items-center gap-1">
              <Calendar className="h-3 w-3 shrink-0" aria-hidden />
              {date}
            </span>
          )}
          {problem.submission_count > 1 && (
            <span>{problem.submission_count} attempts</span>
          )}
          {problem.topics?.length > 0 && (
            <span className="flex items-center gap-1.5">
              <Tag className="h-3 w-3 shrink-0" aria-hidden />
              <span className="truncate max-w-[200px]">
                {problem.topics.slice(0, 4).join(', ')}
                {problem.topics.length > 4 && ` +${problem.topics.length - 4}`}
              </span>
            </span>
          )}
        </div>
      </div>

      <Button
        variant="ghost"
        size="icon-sm"
        onClick={() => onView(problem)}
        aria-label={`View submissions for ${problem.problem_title}`}
        title="View submissions"
      >
        <Eye className="h-3.5 w-3.5" aria-hidden />
      </Button>
    </div>
  )
}

/* ─── Main page ──────────────────────────────────────────── */
export default function Problems() {
  const navigate = useNavigate()
  const [selectedPlatform, setSelectedPlatform] = useState('all')
  usePageTitle('Problems')

  const { data: connectedPlatforms } = useQuery({
    queryKey: ['platforms'],
    queryFn: platformApi.getConnectedPlatforms,
  })

  const { data: allProblems, isLoading } = useQuery({
    queryKey: ['all-problems', connectedPlatforms],
    queryFn: async () => {
      if (!connectedPlatforms?.length) return []
      const arrays = await Promise.all(
        connectedPlatforms.map(async (platform) => {
          try {
            const problems = await platformApi.getPlatformProblems(platform.id)
            return problems.map((p) => ({ ...p, platform }))
          } catch {
            return []
          }
        })
      )
      return arrays.flat()
    },
    enabled: !!connectedPlatforms?.length,
  })

  const filtered = (allProblems ?? []).filter(
    (p) => selectedPlatform === 'all' || p.platform?.platform_name === selectedPlatform
  )

  const handleView = (problem) =>
    navigate(`/problems/${problem.platform.id}/${problem.id}`)

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title="Problems"
        description="All problems you've solved across connected platforms"
      />

      {/* Platform filter strip */}
      {connectedPlatforms?.length > 0 && (
        <div className="flex gap-2 flex-wrap" role="group" aria-label="Filter by platform">
          {['all', ...(connectedPlatforms?.map((p) => p.platform_name) ?? [])].map((name) => (
            <Button
              key={name}
              variant={selectedPlatform === name ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedPlatform(name)}
              className="capitalize"
            >
              {name === 'all' ? 'All Platforms' : name}
            </Button>
          ))}
        </div>
      )}

      {/* List */}
      <div className="bi-section">
        {isLoading ? (
          <div className="divide-y divide-border">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="px-5 py-4 space-y-2">
                <div className="h-4 skeleton rounded w-1/2" />
                <div className="h-3 skeleton rounded w-1/3" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={FileCode}
            title={selectedPlatform === 'all' ? 'No problems yet' : `No problems from ${selectedPlatform}`}
            message={
              !connectedPlatforms?.length
                ? 'Connect a coding platform and sync to see your solved problems here.'
                : 'Sync your platforms to pull in the latest solved problems.'
            }
            action={
              !connectedPlatforms?.length && (
                <Link to="/platforms">
                  <Button size="sm">
                    <LinkIcon className="h-3.5 w-3.5" aria-hidden />
                    Connect Platform
                  </Button>
                </Link>
              )
            }
          />
        ) : (
          <>
            <div className="bi-section-header">
              <p className="bi-section-title">
                {filtered.length} problem{filtered.length !== 1 ? 's' : ''}
              </p>
            </div>
            <div className="divide-y divide-border">
              {filtered.map((problem) => (
                <ProblemRow
                  key={`${problem.platform?.id}-${problem.id}`}
                  problem={problem}
                  onView={handleView}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
