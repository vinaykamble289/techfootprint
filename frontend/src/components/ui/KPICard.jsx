import { cn } from '../../utils/cn'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'

/**
 * KPICard — primary metric display component for dashboards
 *
 * Props:
 *   title      — metric label
 *   value      — primary value (string | number)
 *   subtitle   — secondary descriptor
 *   delta      — numeric change (+/-)
 *   deltaLabel — unit suffix after delta (default: '%')
 *   icon       — Lucide icon component
 *   color      — 'blue' | 'green' | 'amber' | 'red' | 'purple' | 'teal'
 *   loading    — show skeleton
 *   onClick    — makes card interactive
 */

const colorMap = {
  blue:   {
    iconBg:   'bg-blue-50 dark:bg-blue-900/20',
    iconText: 'text-blue-600 dark:text-blue-400',
    valText:  'text-foreground',
  },
  green:  {
    iconBg:   'bg-emerald-50 dark:bg-emerald-900/20',
    iconText: 'text-emerald-600 dark:text-emerald-400',
    valText:  'text-foreground',
  },
  amber:  {
    iconBg:   'bg-amber-50 dark:bg-amber-900/20',
    iconText: 'text-amber-600 dark:text-amber-400',
    valText:  'text-foreground',
  },
  red:    {
    iconBg:   'bg-red-50 dark:bg-red-900/20',
    iconText: 'text-red-600 dark:text-red-400',
    valText:  'text-foreground',
  },
  purple: {
    iconBg:   'bg-purple-50 dark:bg-purple-900/20',
    iconText: 'text-purple-600 dark:text-purple-400',
    valText:  'text-foreground',
  },
  teal:   {
    iconBg:   'bg-teal-50 dark:bg-teal-900/20',
    iconText: 'text-teal-600 dark:text-teal-400',
    valText:  'text-foreground',
  },
}

function KPISkeleton({ className }) {
  return (
    <div className={cn('kpi-card space-y-3', className)}>
      <div className="flex items-start justify-between">
        <div className="h-3 w-20 skeleton rounded" />
        <div className="h-9 w-9 skeleton rounded-lg" />
      </div>
      <div className="h-7 w-16 skeleton rounded" />
      <div className="h-3 w-28 skeleton rounded" />
    </div>
  )
}

export default function KPICard({
  title,
  value,
  subtitle,
  delta,
  deltaLabel,
  icon: Icon,
  color = 'blue',
  loading = false,
  className,
  onClick,
}) {
  if (loading) return <KPISkeleton className={className} />

  const c = colorMap[color] ?? colorMap.blue
  const DeltaIcon = delta > 0 ? TrendingUp : delta < 0 ? TrendingDown : Minus
  const deltaClass = delta > 0
    ? 'text-emerald-600 dark:text-emerald-400'
    : delta < 0
      ? 'text-red-500 dark:text-red-400'
      : 'text-muted-foreground'

  return (
    <div
      className={cn(
        'kpi-card',
        onClick && 'cursor-pointer focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
        className,
      )}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => e.key === 'Enter' && onClick(e) : undefined}
    >
      {/* label + icon row */}
      <div className="flex items-start justify-between mb-3">
        <p className="kpi-label">{title}</p>
        {Icon && (
          <div className={cn('h-9 w-9 rounded-lg flex items-center justify-center shrink-0', c.iconBg)}>
            <Icon className={cn('h-4.5 w-4.5', c.iconText)} aria-hidden />
          </div>
        )}
      </div>

      {/* primary value */}
      <p className={cn('kpi-value tabular-nums', c.valText)}>
        {value ?? '—'}
      </p>

      {/* delta + subtitle */}
      {(subtitle || delta !== undefined) && (
        <div className="flex items-center gap-2 mt-2 flex-wrap">
          {delta !== undefined && (
            <span className={cn('inline-flex items-center gap-0.5 text-xs font-semibold', deltaClass)}>
              <DeltaIcon className="h-3 w-3" aria-hidden />
              {Math.abs(delta)}{deltaLabel ?? '%'}
            </span>
          )}
          {subtitle && (
            <p className="text-xs text-muted-foreground truncate">{subtitle}</p>
          )}
        </div>
      )}
    </div>
  )
}
