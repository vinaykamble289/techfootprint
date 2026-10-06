import { Menu, Bell, Search, Code2 } from 'lucide-react'
import { useAuthStore } from '../stores/authStore'
import { useState } from 'react'

export default function Navbar({ onMenuClick }) {
  const { user } = useAuthStore()
  const [searchFocused, setSearchFocused] = useState(false)

  const initial = (user?.full_name?.[0] ?? user?.username?.[0] ?? 'U').toUpperCase()
  const displayName = user?.full_name ?? user?.username

  return (
    <header className="sticky top-0 z-30 h-14 bg-card/90 backdrop-blur-md border-b border-border flex items-center px-4 sm:px-6 gap-4">

      {/* Mobile — menu trigger + brand mark */}
      <div className="flex items-center gap-3 lg:hidden">
        <button
          onClick={onMenuClick}
          className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" aria-hidden />
        </button>
        <div className="flex items-center gap-1.5">
          <div className="h-6 w-6 rounded-md bg-primary flex items-center justify-center">
            <Code2 className="h-3.5 w-3.5 text-primary-foreground" aria-hidden />
          </div>
          <span className="text-sm font-bold tracking-tight">TechFootPrint</span>
        </div>
      </div>

      {/* Search — desktop */}
      <div className="flex-1 max-w-xs hidden sm:block">
        <label className="sr-only" htmlFor="navbar-search">Search problems and topics</label>
        <div className="relative">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none"
            aria-hidden
          />
          <input
            id="navbar-search"
            type="search"
            placeholder="Search problems, topics…"
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            className={[
              'w-full pl-9 pr-4 py-1.5 text-sm rounded-lg bg-secondary border',
              'placeholder:text-muted-foreground text-foreground',
              'transition-[border-color,box-shadow,max-width] duration-200',
              'focus:outline-none focus:ring-2 focus:ring-ring/50',
              searchFocused
                ? 'border-primary/40 shadow-[0_0_0_3px_hsl(var(--ring)/0.15)]'
                : 'border-transparent',
            ].join(' ')}
          />
        </div>
      </div>

      {/* Spacer */}
      <div className="flex-1 sm:flex-none" />

      {/* Right cluster */}
      <div className="flex items-center gap-1">
        {/* Notifications */}
        <button
          className="relative p-2 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground"
          aria-label="View notifications"
        >
          <Bell className="h-4 w-4" aria-hidden />
          {/* Unread dot */}
          <span
            className="absolute top-2 right-2 h-1.5 w-1.5 bg-primary rounded-full ring-2 ring-card"
            aria-hidden
          />
        </button>

        {/* Divider */}
        <div className="h-5 w-px bg-border mx-1" aria-hidden />

        {/* User avatar */}
        <div className="flex items-center gap-2 pl-1">
          <div
            className="h-7 w-7 rounded-full bg-primary/10 ring-1 ring-primary/20 flex items-center justify-center text-primary font-semibold text-xs select-none shrink-0"
            aria-hidden
          >
            {initial}
          </div>
          <span className="text-sm font-medium hidden sm:block text-foreground leading-none">
            {displayName}
          </span>
        </div>
      </div>
    </header>
  )
}
