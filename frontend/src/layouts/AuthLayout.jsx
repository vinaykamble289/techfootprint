import { Outlet } from 'react-router-dom'
import { Link } from 'react-router-dom'
import { Code2 } from 'lucide-react'

/**
 * AuthLayout — clean, centered shell for login and other auth flows.
 * Intentionally minimal: logo above the card, fine print below.
 * No background blobs or gradients.
 */
export default function AuthLayout() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 sm:p-8">

      {/* Subtle top-center brand mark */}
      <Link
        to="/"
        className="group flex items-center gap-2.5 mb-8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg p-1 -m-1"
        aria-label="Back to TechFootPrint homepage"
      >
        <div className="h-8 w-8 rounded-xl bg-primary flex items-center justify-center shadow-sm group-hover:shadow-md transition-shadow">
          <Code2 className="h-4 w-4 text-primary-foreground" aria-hidden />
        </div>
        <span className="text-base font-bold tracking-tight">TechFootPrint</span>
      </Link>

      {/* Form card slot */}
      <div className="w-full max-w-[400px]">
        <Outlet />
      </div>

      {/* Footer */}
      <p className="mt-8 text-xs text-muted-foreground">
        © {new Date().getFullYear()} TechFootPrint. All rights reserved.
      </p>
    </div>
  )
}
