import { cn } from '@/utils/cn'

/**
 * EmptyState — polished zero-data placeholder
 *
 * Props:
 *   icon      — Lucide icon component
 *   title     — short headline
 *   message   — explanatory body text
 *   action    — optional ReactNode (usually a Button or Link)
 *   className — wrapper class override
 */
export default function EmptyState({ icon: Icon, title, message, action, className }) {
  return (
    <div className={cn('empty-state', className)} role="status">
      {Icon && (
        <div className="empty-state-icon" aria-hidden>
          <Icon className="h-6 w-6" />
        </div>
      )}
      <p className="empty-state-title">{title}</p>
      {message && (
        <p className="empty-state-desc mt-1">{message}</p>
      )}
      {action && (
        <div className="mt-5">{action}</div>
      )}
    </div>
  )
}
