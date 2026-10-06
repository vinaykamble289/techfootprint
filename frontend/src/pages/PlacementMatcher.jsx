import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { intelligenceApi } from '../services/intelligenceApi'
import { usePageTitle } from '../hooks/usePageTitle'
import { Select } from '../components/ui/Input'
import { Textarea } from '../components/ui/Input'
import { Input } from '../components/ui/Input'
import {
  Briefcase, Search, CheckCircle, XCircle, AlertCircle,
  ChevronDown, ChevronUp, Target, BookOpen, ArrowRight,
  Users, Star, TrendingUp
} from 'lucide-react'
import { cn } from '../utils/cn'
import { useAuthStore } from '../stores/authStore'

const INDUSTRY_OPTIONS = [
  { value: 'fresher', label: 'Fresher / Entry Level' },
  { value: 'junior', label: 'Junior (1-2 years)' },
  { value: 'mid', label: 'Mid-level (3-5 years)' },
]

const MATCH_COLOR = (pct) => {
  if (pct >= 75) return 'text-emerald-500'
  if (pct >= 55) return 'text-blue-500'
  if (pct >= 35) return 'text-yellow-500'
  return 'text-red-500'
}

const MATCH_BG = (pct) => {
  if (pct >= 75) return 'bg-emerald-500'
  if (pct >= 55) return 'bg-blue-500'
  if (pct >= 35) return 'bg-yellow-500'
  return 'bg-red-500'
}

function MatchResult({ result }) {
  const [expanded, setExpanded] = useState(false)
  const pct = result.match_percentage || 0
  const skillAnalysis = result.skill_analysis || {}
  const roadmap = result.improvement_roadmap || []
  const readiness = result.interview_readiness || {}

  return (
    <div className="bi-section">
      {/* Header */}
      <div className="p-6 border-b border-border">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="font-semibold text-lg">Match Analysis</h3>
            <p className="text-sm text-muted-foreground mt-1">{result.recommendation}</p>
          </div>
          <div className="text-center">
            <p className={cn('text-4xl font-bold', MATCH_COLOR(pct))}>{Math.round(pct)}%</p>
            <p className="text-xs text-muted-foreground">Match</p>
          </div>
        </div>

        {/* Match bar */}
        <div className="mt-4 h-3 bg-secondary rounded-full overflow-hidden">
          <div
            className={cn('h-full rounded-full transition-all duration-700', MATCH_BG(pct))}
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Quick stats */}
        <div className="grid grid-cols-3 gap-4 mt-4">
          <div className="text-center">
            <p className="text-lg font-bold text-primary">{skillAnalysis.skill_coverage || 0}%</p>
            <p className="text-xs text-muted-foreground">Skill Coverage</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-bold">{result.problem_solving_score || 0}%</p>
            <p className="text-xs text-muted-foreground">Problem Solving</p>
          </div>
          <div className="text-center">
            <p className={cn(
              'text-lg font-bold',
              readiness.level === 'Ready' ? 'text-emerald-500' :
              readiness.level === 'Partially Ready' ? 'text-yellow-500' : 'text-red-500'
            )}>
              {readiness.level || 'N/A'}
            </p>
            <p className="text-xs text-muted-foreground">Interview Ready</p>
          </div>
        </div>
      </div>

      {/* Skills */}
      <div className="p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Matched skills */}
          <div>
            <p className="text-sm font-medium mb-2 flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-emerald-500" />
              Matched Skills ({skillAnalysis.matched_skills?.length || 0})
            </p>
            <div className="flex flex-wrap gap-2">
              {(skillAnalysis.matched_skills || []).map((s, i) => (
                <span key={i} className="px-2 py-1 bg-emerald-500/10 text-emerald-600 text-xs rounded-full capitalize">
                  {s}
                </span>
              ))}
              {(!skillAnalysis.matched_skills?.length) && (
                <span className="text-xs text-muted-foreground">None matched</span>
              )}
            </div>
          </div>

          {/* Missing skills */}
          <div>
            <p className="text-sm font-medium mb-2 flex items-center gap-2">
              <XCircle className="h-4 w-4 text-red-500" />
              Missing Skills ({skillAnalysis.missing_skills?.length || 0})
            </p>
            <div className="flex flex-wrap gap-2">
              {(skillAnalysis.missing_skills || []).map((s, i) => (
                <span key={i} className="px-2 py-1 bg-red-500/10 text-red-500 text-xs rounded-full capitalize">
                  {s}
                </span>
              ))}
              {(!skillAnalysis.missing_skills?.length) && (
                <span className="text-xs text-muted-foreground">No gaps!</span>
              )}
            </div>
          </div>
        </div>

        {/* Interview readiness factors */}
        {readiness.factors?.length > 0 && (
          <div>
            <p className="text-sm font-medium mb-2">Interview Readiness Factors</p>
            <div className="space-y-1">
              {readiness.factors.map((f, i) => (
                <p key={i} className={cn(
                  'text-xs',
                  f.startsWith('✓') ? 'text-emerald-600' : 'text-muted-foreground'
                )}>
                  {f}
                </p>
              ))}
            </div>
          </div>
        )}

        {/* Roadmap toggle */}
        {roadmap.length > 0 && (
          <div>
            <button
              onClick={() => setExpanded(!expanded)}
              className="flex items-center gap-2 text-sm font-medium text-primary hover:underline"
            >
              {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              Learning Roadmap ({roadmap.length} items)
            </button>

            {expanded && (
              <div className="mt-3 space-y-3">
                {roadmap.map((item, i) => (
                  <div key={i} className="flex gap-3 p-3 bg-secondary rounded-lg">
                    <BookOpen className="h-4 w-4 mt-0.5 text-primary shrink-0" />
                    <div>
                      <p className="text-sm font-medium capitalize">{item.skill}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{item.resource}</p>
                      <p className="text-xs text-muted-foreground">
                        Est. time: {item.estimated_time}
                      </p>
                    </div>
                    <span className={cn(
                      'text-xs px-2 py-0.5 rounded-full h-fit ml-auto shrink-0',
                      item.priority === 'high'
                        ? 'bg-red-500/20 text-red-500'
                        : 'bg-yellow-500/20 text-yellow-500'
                    )}>
                      {item.priority}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function CandidateRow({ candidate, rank }) {
  const pct = candidate.match_percentage || 0
  return (
    <div className="flex items-center gap-4 p-4 hover:bg-secondary/50 rounded-lg transition-colors">
      <span className="text-muted-foreground text-sm w-6 text-center font-medium">{rank}</span>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-sm truncate">
          {candidate.full_name || candidate.username}
        </p>
        <p className="text-xs text-muted-foreground">
          {candidate.department || 'N/A'} · Batch {candidate.batch_year || 'N/A'}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <div className="text-right">
          <p className={cn('font-bold text-sm', MATCH_COLOR(pct))}>{Math.round(pct)}%</p>
          <p className="text-xs text-muted-foreground">{candidate.recommendation}</p>
        </div>
        <div className="w-16 h-2 bg-secondary rounded-full overflow-hidden">
          <div
            className={cn('h-full rounded-full', MATCH_BG(pct))}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    </div>
  )
}

export default function PlacementMatcher() {
  const { user } = useAuthStore()
  const isStaff = ['faculty', 'dept_admin', 'management', 'super_admin'].includes(user?.role)
  usePageTitle('Job Matcher')

  const [jd, setJd] = useState('')
  const [skills, setSkills] = useState('')
  const [expLevel, setExpLevel] = useState('fresher')
  const [mode, setMode] = useState('self') // 'self' | 'rank'
  const [batchYear, setBatchYear] = useState('')
  const [department, setDepartment] = useState('')

  const selfMatch = useMutation({
    mutationFn: () => intelligenceApi.matchMeToJob({
      jobDescription: jd,
      requiredSkills: skills.split(',').map(s => s.trim()).filter(Boolean),
      experienceLevel: expLevel,
    }),
  })

  const rankMutation = useMutation({
    mutationFn: () => intelligenceApi.rankCandidates({
      jobDescription: jd,
      requiredSkills: skills.split(',').map(s => s.trim()).filter(Boolean),
      batchYear: batchYear ? parseInt(batchYear) : null,
      department: department || null,
      topN: 20,
    }),
  })

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!jd.trim()) return
    if (mode === 'self') selfMatch.mutate()
    else rankMutation.mutate()
  }

  const isLoading = selfMatch.isPending || rankMutation.isPending

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="page-title flex items-center gap-2">
          <Briefcase className="h-5 w-5 text-primary" aria-hidden />
          AI Placement Matcher
        </h1>
        <p className="page-description">
          Match students to job descriptions using AI-powered skill analysis
        </p>
      </div>

      {/* Mode toggle (staff only) */}
      {isStaff && (
        <div className="flex gap-1 bg-secondary p-1 rounded-xl w-fit">
          {[
            { id: 'self', label: 'Match Myself', icon: Target },
            { id: 'rank', label: 'Rank Candidates', icon: Users },
          ].map(m => (
            <button
              key={m.id}
              onClick={() => setMode(m.id)}
              className={cn(
                'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all',
                mode === m.id
                  ? 'bg-card shadow-sm text-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <m.icon className="h-4 w-4" />
              {m.label}
            </button>
          ))}
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="bi-section p-6 space-y-4">
        <div>
          <label className="field-label" htmlFor="pm-jd">Job Description <span className="text-destructive">*</span></label>
          <Textarea
            id="pm-jd"
            value={jd}
            onChange={e => setJd(e.target.value)}
            placeholder="Paste the full job description here…"
            rows={6}
            required
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="field-label" htmlFor="pm-skills">Required Skills</label>
            <Input
              id="pm-skills"
              value={skills}
              onChange={e => setSkills(e.target.value)}
              placeholder="e.g. Python, FastAPI, SQL, Docker"
            />
            <p className="field-helper">Comma-separated, optional</p>
          </div>
          <div>
            <label className="field-label" htmlFor="pm-exp">Experience Level</label>
            <Select
              id="pm-exp"
              value={expLevel}
              onChange={e => setExpLevel(e.target.value)}
            >
              {INDUSTRY_OPTIONS.map(o => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </Select>
          </div>
        </div>

        {/* Rank mode filters */}
        {mode === 'rank' && isStaff && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-border">
            <div>
              <label className="field-label" htmlFor="pm-batch">Filter by Batch Year</label>
              <Input
                id="pm-batch"
                value={batchYear}
                onChange={e => setBatchYear(e.target.value)}
                placeholder="e.g. 2025"
                type="number"
              />
            </div>
            <div>
              <label className="field-label" htmlFor="pm-dept">Filter by Department</label>
              <Input
                id="pm-dept"
                value={department}
                onChange={e => setDepartment(e.target.value)}
                placeholder="e.g. Computer Science"
              />
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={isLoading || !jd.trim()}
          className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-6 py-2.5 rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors active:scale-[0.98]"
        >
          {isLoading ? (
            <>
              <div className="h-4 w-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" aria-hidden />
              Analyzing…
            </>
          ) : (
            <>
              <Search className="h-4 w-4" aria-hidden />
              {mode === 'self' ? 'Analyze My Match' : 'Rank Candidates'}
            </>
          )}
        </button>
      </form>

      {/* Self match result */}
      {selfMatch.data && <MatchResult result={selfMatch.data} />}

      {/* Rank candidates result */}
      {rankMutation.data && (
        <div className="bi-section">
          <div className="bi-section-header">
            <div>
              <p className="bi-section-title">Candidate Rankings</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {rankMutation.data.total_candidates} candidates analyzed
              </p>
            </div>
          </div>
          <div className="divide-y divide-border">
            {(rankMutation.data.top_candidates || []).map((c, i) => (
              <CandidateRow key={c.user_id} candidate={c} rank={i + 1} />
            ))}
          </div>
        </div>
      )}

      {/* Errors */}
      {(selfMatch.isError || rankMutation.isError) && (
        <div className="flex items-center gap-2 p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-sm text-red-500">
          <AlertCircle className="h-4 w-4 shrink-0" />
          Failed to analyze. Please try again.
        </div>
      )}
    </div>
  )
}
