import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import PageHeader from '../components/ui/PageHeader'
import EmptyState from '../components/ui/EmptyState'
import { usePageTitle } from '../hooks/usePageTitle'
import {
  MessageSquare, ThumbsUp, CheckCircle2, Plus, Search,
  AlertCircle,
} from 'lucide-react'
import { discussionsApi } from '../services/api'
import { cn } from '../utils/cn'

/* ─── Discussion card ────────────────────────────────────── */
function DiscussionCard({ discussion: d }) {
  const date = d.created_at
    ? new Date(d.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
    : null

  return (
    <Link
      to={`/discussions/${d.id}`}
      className="block bi-section hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xl transition-shadow"
    >
      <div className="px-5 py-4">
        <div className="flex items-start gap-4">
          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1.5">
              <h2 className="text-sm font-semibold leading-snug">{d.title}</h2>
              {d.is_solved && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" aria-hidden />
                  Solved
                </span>
              )}
            </div>

            <p className="text-xs text-muted-foreground line-clamp-2 mb-2 leading-relaxed">
              {d.content}
            </p>

            <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
              <span>{d.full_name ?? d.username}</span>
              {date && <><span aria-hidden>·</span><span>{date}</span></>}
              {d.problem_title && (
                <>
                  <span aria-hidden>·</span>
                  <span className="text-primary font-medium truncate max-w-[160px]">{d.problem_title}</span>
                </>
              )}
            </div>

            {d.tags?.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {d.tags.map((tag, i) => (
                  <span key={i} className="text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-secondary text-secondary-foreground">
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Stats */}
          <div className="flex flex-col items-end gap-2 shrink-0 text-xs text-muted-foreground">
            <div className="flex items-center gap-1">
              <ThumbsUp className="h-3 w-3" aria-hidden />
              <span className="tabular-nums">{d.upvotes ?? 0}</span>
            </div>
            <div className="flex items-center gap-1">
              <MessageSquare className="h-3 w-3" aria-hidden />
              <span className="tabular-nums">{d.reply_count ?? 0}</span>
            </div>
          </div>
        </div>
      </div>
    </Link>
  )
}

/* ─── Main page ──────────────────────────────────────────── */
export default function Discussions() {
  usePageTitle('Discussions')
  const [search, setSearch]           = useState('')
  const [sortBy, setSortBy]           = useState('recent')
  const [filterSolved, setFilterSolved] = useState('all')

  const { data, isLoading, error } = useQuery({
    queryKey: ['discussions', search, sortBy, filterSolved],
    queryFn: () => discussionsApi.getAll({
      sort_by: sortBy,
      ...(search && { search }),
      ...(filterSolved !== 'all' && { is_solved: filterSolved === 'solved' }),
    }),
    retry: 1,
  })

  const discussions = data?.discussions ?? []

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        title="Peer Discussions"
        description="Ask questions, share approaches, and help others"
      >
        <Link to="/discussions/new">
          <Button size="sm">
            <Plus className="h-3.5 w-3.5" aria-hidden />
            New Discussion
          </Button>
        </Link>
      </PageHeader>

      {/* Filter row */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" aria-hidden />
          <Input
            type="search"
            placeholder="Search discussions…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
            aria-label="Search discussions"
          />
        </div>
        <Select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          aria-label="Sort discussions"
        >
          <option value="recent">Recent</option>
          <option value="popular">Popular</option>
          <option value="replies">Most Replies</option>
        </Select>
        <Select
          value={filterSolved}
          onChange={(e) => setFilterSolved(e.target.value)}
          aria-label="Filter by solved status"
        >
          <option value="all">All</option>
          <option value="unsolved">Unsolved</option>
          <option value="solved">Solved</option>
        </Select>
      </div>

      {/* Error state */}
      {error && (
        <div className="bi-section">
          <EmptyState
            icon={AlertCircle}
            title="Could not load discussions"
            message={error.message ?? 'Try refreshing the page or signing in again.'}
          />
        </div>
      )}

      {/* Loading */}
      {isLoading && (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bi-section">
              <div className="px-5 py-4 space-y-2">
                <div className="h-4 skeleton rounded w-2/3" />
                <div className="h-3 skeleton rounded w-full" />
                <div className="h-3 skeleton rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty */}
      {!isLoading && !error && discussions.length === 0 && (
        <div className="bi-section">
          <EmptyState
            icon={MessageSquare}
            title="No discussions yet"
            message={search ? 'Nothing matches your search. Try different keywords.' : 'Be the first to start a discussion.'}
            action={
              !search && (
                <Link to="/discussions/new">
                  <Button size="sm">
                    <Plus className="h-3.5 w-3.5" aria-hidden />
                    Start a Discussion
                  </Button>
                </Link>
              )
            }
          />
        </div>
      )}

      {/* List */}
      {!isLoading && !error && discussions.length > 0 && (
        <div className="space-y-3">
          {discussions.map((d) => (
            <DiscussionCard key={d.id} discussion={d} />
          ))}
        </div>
      )}
    </div>
  )
}
