import { cn } from '@/utils/cn'

/**
 * PageHeader — consistent page-level header with title, description, and optional actions
 *
 * Props:
 *   title       — string | ReactNode
 *   description — optional string | ReactNode
 *   children    — right-side action slot
 *   className   — override wrapper classes
 */
export default function PageHeader({ title, description, children, className }) {
  return (
    <header className={cn('page-header', className)}>
      <div className="min-w-0">
        <h1 className="page-title text-balance">{title}</h1>
        {description && (
          <p className="page-description text-pretty">{description}</p>
        )}
      </div>
      {children && (
        <div className="flex items-center gap-2 shrink-0">
          {children}
        </div>
      )}
    </header>
  )
}
