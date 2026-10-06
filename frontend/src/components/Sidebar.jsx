import { NavLink, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../stores/authStore'
import { useThemeStore } from '../stores/themeStore'
import { useChatStore } from '../stores/chatStore'
import { cn } from '../utils/cn'
import {
  LayoutDashboard, Code2, BarChart3, Link as LinkIcon, User, Settings,
  X, MessageSquare, FileText, Users, Building2, ShieldCheck, Lightbulb,
  Trophy, GraduationCap, TrendingUp, LogOut, Sun, Moon,
  BookOpen, Target, Activity, MessagesSquare, Brain, Github,
  Briefcase, AlertTriangle, Bot,
} from 'lucide-react'

/* ─── Navigation definitions ─────────────────────────────── */

const studentNav = [
  { group: 'Overview', items: [
    { name: 'Dashboard',     href: '/dashboard',   icon: LayoutDashboard },
    { name: 'AI Suggestions',href: '/suggestions', icon: Lightbulb,   badge: 'AI' },
    { name: 'Analytics',     href: '/analytics',   icon: BarChart3 },
  ]},
  { group: 'Intelligence', items: [
    { name: 'My Intelligence',  href: '/intelligence',        icon: Brain,    badge: 'NEW' },
    { name: 'GitHub Analysis',  href: '/github-intelligence', icon: Github },
    { name: 'Job Matcher',      href: '/placement-matcher',   icon: Briefcase },
  ]},
  { group: 'Practice', items: [
    { name: 'Problems',     href: '/problems',     icon: Code2 },
    { name: 'Submissions',  href: '/submissions',  icon: FileText },
    { name: 'Discussions',  href: '/discussions',  icon: MessageSquare },
  ]},
  { group: 'Profile', items: [
    { name: 'Platforms',  href: '/platforms',  icon: LinkIcon },
    { name: 'Portfolio',  href: '/portfolio',  icon: User },
    { name: 'Settings',   href: '/settings',   icon: Settings },
  ]},
  { group: 'Communication', items: [
    { name: 'Messages', href: '/chat', icon: MessagesSquare, unreadKey: true },
  ]},
]

const facultyNav = [
  { group: 'Overview', items: [
    { name: 'Faculty Dashboard', href: '/faculty',          icon: LayoutDashboard },
    { name: 'Manage Students',   href: '/faculty/students', icon: Users },
    { name: 'My College',        href: '/my-college',       icon: Building2 },
  ]},
  { group: 'Intelligence', items: [
    { name: 'Job Matcher',     href: '/placement-matcher',   icon: Briefcase },
    { name: 'GitHub Analysis', href: '/github-intelligence', icon: Github },
  ]},
  { group: 'My Profile', items: [
    { name: 'Dashboard', href: '/dashboard', icon: Activity },
    { name: 'Analytics', href: '/analytics', icon: BarChart3 },
    { name: 'Settings',  href: '/settings',  icon: Settings },
  ]},
  { group: 'Communication', items: [
    { name: 'Messages', href: '/chat', icon: MessagesSquare, unreadKey: true },
  ]},
]

const managementNav = [
  { group: 'BI Dashboard', items: [
    { name: 'College Overview',  href: '/management',       icon: Building2 },
    { name: 'My College',        href: '/my-college',       icon: Building2 },
    { name: 'Manage Students',   href: '/faculty/students', icon: Users },
  ]},
  { group: 'AI Intelligence', items: [
    { name: 'Gap Analysis',      href: '/gap-analysis',       icon: AlertTriangle, badge: 'AI' },
    { name: 'Placement Matcher', href: '/placement-matcher',  icon: Briefcase },
    { name: 'Analytics Chatbot', href: '/chatbot',            icon: Bot,           badge: 'AI' },
  ]},
  { group: 'Communication', items: [
    { name: 'Messages', href: '/chat', icon: MessagesSquare, unreadKey: true },
  ]},
  { group: 'System', items: [
    { name: 'Settings', href: '/settings', icon: Settings },
  ]},
]

const adminNav = [
  { group: 'System', items: [
    { name: 'Admin Dashboard', href: '/admin',          icon: ShieldCheck },
    { name: 'Colleges',        href: '/admin/colleges', icon: Building2 },
    { name: 'Faculty',         href: '/admin/faculty',  icon: GraduationCap },
    { name: 'Users',           href: '/admin/users',    icon: Users },
  ]},
  { group: 'AI Intelligence', items: [
    { name: 'Gap Analysis',      href: '/gap-analysis',      icon: AlertTriangle, badge: 'AI' },
    { name: 'Placement Matcher', href: '/placement-matcher', icon: Briefcase },
    { name: 'Analytics Chatbot', href: '/chatbot',           icon: Bot,           badge: 'AI' },
  ]},
  { group: 'Student Management', items: [
    { name: 'Manage Students', href: '/faculty/students', icon: Users },
    { name: 'My College',      href: '/my-college',       icon: Building2 },
  ]},
  { group: 'Communication', items: [
    { name: 'Messages', href: '/chat', icon: MessagesSquare, unreadKey: true },
  ]},
  { group: 'Settings', items: [
    { name: 'Settings', href: '/settings', icon: Settings },
  ]},
]

function getNavByRole(role) {
  if (role === 'faculty') return facultyNav
  if (role === 'dept_admin' || role === 'management') return managementNav
  if (role === 'super_admin') return adminNav
  return studentNav
}

/* ─── Role label/color map ─────────────────────────────────── */
const ROLE_LABEL = {
  student:     'Student',
  faculty:     'Faculty',
  dept_admin:  'Dept. Admin',
  management:  'Management',
  super_admin: 'Super Admin',
}

const ROLE_BADGE = {
  student:     'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  faculty:     'bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
  dept_admin:  'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  management:  'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
  super_admin: 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300',
}

/* ─── Sidebar ──────────────────────────────────────────────── */
export default function Sidebar({ open, setOpen }) {
  const { user, logout } = useAuthStore()
  const { theme, toggleTheme } = useThemeStore()
  const { unreadTotal } = useChatStore()
  const navigate = useNavigate()
  const nav = getNavByRole(user?.role)

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const initial = (user?.full_name?.[0] ?? user?.username?.[0] ?? 'U').toUpperCase()
  const displayName = user?.full_name ?? user?.username ?? 'User'
  const roleLabel = ROLE_LABEL[user?.role] ?? 'User'
  const roleBadge = ROLE_BADGE[user?.role] ?? 'bg-secondary text-secondary-foreground'

  return (
    <>
      {/* Backdrop — mobile only */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] lg:hidden"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Main navigation"
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-card border-r border-border',
          'transform transition-transform duration-200 ease-out lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        {/* ── Logo ── */}
        <div className="flex h-14 items-center justify-between px-5 border-b border-border shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="h-7 w-7 rounded-lg bg-primary flex items-center justify-center shadow-xs shrink-0">
              <Code2 className="h-3.5 w-3.5 text-white" aria-hidden />
            </div>
            <div className="leading-none">
              <p className="text-sm font-bold tracking-tight">TechFootPrint</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">College Analytics</p>
            </div>
          </div>
          {/* Mobile close */}
          <button
            onClick={() => setOpen(false)}
            className="lg:hidden p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>

        {/* ── User info ── */}
        <div className="px-4 py-3 border-b border-border shrink-0">
          <div className="flex items-center gap-3">
            <div
              className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-xs shrink-0 ring-1 ring-primary/20"
              aria-hidden
            >
              {initial}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate leading-tight">{displayName}</p>
              <span className={cn('inline-block text-[10px] font-medium px-1.5 py-0.5 rounded-full mt-0.5', roleBadge)}>
                {roleLabel}
              </span>
            </div>
          </div>
        </div>

        {/* ── Navigation ── */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Sidebar navigation">
          {nav.map((group) => (
            <div key={group.group}>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground px-3 mb-1.5">
                {group.group}
              </p>
              <ul className="space-y-0.5" role="list">
                {group.items.map((item) => (
                  <li key={item.name}>
                    <NavLink
                      to={item.href}
                      onClick={() => setOpen(false)}
                      className={({ isActive }) =>
                        cn('nav-item', isActive && 'active')
                      }
                      aria-current={undefined /* NavLink handles this */}
                    >
                      <item.icon className="h-4 w-4 shrink-0" aria-hidden />
                      <span className="flex-1 truncate">{item.name}</span>

                      {/* Badge — "AI" / "NEW" */}
                      {item.badge && (
                        <span className="text-[9px] font-bold bg-primary text-white px-1.5 py-0.5 rounded-full leading-none">
                          {item.badge}
                        </span>
                      )}

                      {/* Unread messages badge */}
                      {item.unreadKey && unreadTotal > 0 && (
                        <span
                          className="text-[9px] font-bold bg-red-500 text-white px-1.5 py-0.5 rounded-full min-w-[18px] text-center leading-none"
                          aria-label={`${unreadTotal} unread messages`}
                        >
                          {unreadTotal > 99 ? '99+' : unreadTotal}
                        </span>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        {/* ── Footer actions ── */}
        <div className="border-t border-border px-3 py-3 space-y-0.5 shrink-0">
          <button
            onClick={toggleTheme}
            className="nav-item w-full"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark'
              ? <Sun className="h-4 w-4" aria-hidden />
              : <Moon className="h-4 w-4" aria-hidden />
            }
            <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
          </button>

          <button
            onClick={handleLogout}
            className="nav-item w-full !text-red-500 hover:!text-red-600 hover:!bg-red-50 dark:hover:!bg-red-900/20"
          >
            <LogOut className="h-4 w-4" aria-hidden />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  )
}
