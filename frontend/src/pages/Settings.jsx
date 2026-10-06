import { useEffect, useState } from 'react'
import { Button } from '../components/ui/Button'
import { Input, Textarea } from '../components/ui/Input'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '../components/ui/Card'
import PageHeader from '../components/ui/PageHeader'
import { usePageTitle } from '../hooks/usePageTitle'
import { User, Save, ExternalLink, Lock, Eye, EyeOff, Copy, Check, AlertCircle } from 'lucide-react'
import { userApi } from '../services/userApi'
import { portfolioApi } from '../services/portfolioApi'
import { useUserStore } from '../stores/userStore'
import { useAuthStore } from '../stores/authStore'
import { useMutation } from '@tanstack/react-query'
import toast from 'react-hot-toast'

/* ─── Section wrapper (consistent spacing) ────────────────── */
function Section({ title, description, icon: Icon, children }) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2.5">
          {Icon && (
            <div className="h-8 w-8 rounded-lg bg-secondary flex items-center justify-center shrink-0">
              <Icon className="h-4 w-4 text-muted-foreground" aria-hidden />
            </div>
          )}
          <div>
            <CardTitle>{title}</CardTitle>
            {description && <CardDescription className="mt-0.5">{description}</CardDescription>}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {children}
      </CardContent>
    </Card>
  )
}

/* ─── Field wrapper ────────────────────────────────────────── */
function Field({ label, htmlFor, error, helper, children }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="field-label">{label}</label>
      {children}
      {error  && <p className="field-error" role="alert"><AlertCircle className="h-3 w-3 shrink-0" aria-hidden />{error}</p>}
      {helper && !error && <p className="field-helper">{helper}</p>}
    </div>
  )
}

/* ─── Password field ────────────────────────────────────────── */
function PasswordField({ id, label, value, onChange, placeholder, required }) {
  const [show, setShow] = useState(false)
  return (
    <Field label={label} htmlFor={id}>
      <div className="relative">
        <Input
          id={id}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          className="pr-10"
          autoComplete="off"
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 rounded text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={show ? 'Hide password' : 'Show password'}
        >
          {show ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
        </button>
      </div>
    </Field>
  )
}

/* ─── Main page ─────────────────────────────────────────────── */
export default function Settings() {
  const { profile, setProfile } = useUserStore()
  const { user } = useAuthStore()
  usePageTitle('Settings')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving]   = useState(false)
  const [portfolioUrl, setPortfolioUrl] = useState(null)
  const [copied, setCopied] = useState(false)

  const [formData, setFormData] = useState({
    bio: '', avatar_url: '', location: '', website: '',
    github_username: '', linkedin_url: '', is_public: true,
  })
  const [pwForm, setPwForm] = useState({
    current_password: '', new_password: '', confirm_password: '',
  })

  useEffect(() => { loadProfile() }, [])

  const loadProfile = async () => {
    try {
      setLoading(true)
      const profileData = await userApi.getProfile()
      setProfile(profileData)
      setFormData({
        bio:             profileData.bio              ?? '',
        avatar_url:      profileData.avatar_url       ?? '',
        location:        profileData.location         ?? '',
        website:         profileData.website          ?? '',
        github_username: profileData.github_username  ?? '',
        linkedin_url:    profileData.linkedin_url     ?? '',
        is_public:       profileData.is_public        ?? true,
      })
      if (profileData.portfolio_slug) {
        setPortfolioUrl(`/portfolio/${profileData.portfolio_slug}`)
      }
    } catch (error) {
      if (error.response?.status !== 404) {
        console.error('Failed to load profile:', error)
      }
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }))
  }

  const handleProfileSubmit = async (e) => {
    e.preventDefault()
    try {
      setSaving(true)
      const updated = profile
        ? await userApi.updateProfile(formData)
        : await userApi.createProfile(formData)
      setProfile(updated)
      toast.success('Profile saved')
    } catch (error) {
      toast.error('Failed to save profile')
      console.error(error)
    } finally {
      setSaving(false)
    }
  }

  const handleGeneratePortfolio = async () => {
    try {
      const result = await portfolioApi.generatePortfolio()
      setPortfolioUrl(result.portfolio_url)
      toast.success('Portfolio generated')
    } catch (error) {
      toast.error(error.response?.data?.detail ?? 'Create a profile first to generate a portfolio')
    }
  }

  const handleCopyUrl = async () => {
    if (!portfolioUrl) return
    const full = `${window.location.origin}${portfolioUrl}`
    try {
      await navigator.clipboard.writeText(full)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('Could not copy URL')
    }
  }

  const changePasswordMutation = useMutation({
    mutationFn: userApi.changePassword,
    onSuccess: () => {
      toast.success('Password changed')
      setPwForm({ current_password: '', new_password: '', confirm_password: '' })
    },
    onError: (error) => {
      toast.error(error.response?.data?.detail ?? 'Failed to change password')
    },
  })

  const handlePasswordSubmit = (e) => {
    e.preventDefault()
    if (pwForm.new_password !== pwForm.confirm_password) {
      toast.error('Passwords do not match')
      return
    }
    if (pwForm.new_password.length < 8) {
      toast.error('Password must be at least 8 characters')
      return
    }
    changePasswordMutation.mutate({
      current_password: pwForm.current_password,
      new_password:     pwForm.new_password,
    })
  }

  if (loading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <PageHeader title="Settings" description="Manage your account and preferences" />
        {[...Array(3)].map((_, i) => (
          <Card key={i}>
            <CardHeader>
              <div className="h-5 w-40 skeleton rounded" />
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[...Array(4)].map((_, j) => (
                  <div key={j} className="h-9 skeleton rounded-lg" />
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl">
      <PageHeader
        title="Settings"
        description="Manage your account, profile, and security"
      />

      {/* ── Profile information ── */}
      <Section
        icon={User}
        title="Profile Information"
        description="This information may appear on your public portfolio"
      >
        <form onSubmit={handleProfileSubmit} className="space-y-5">
          {/* Account fields — read-only */}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Username" htmlFor="s-username">
              <Input id="s-username" value={user?.username ?? ''} readOnly />
            </Field>
            <Field label="Email" htmlFor="s-email">
              <Input id="s-email" value={user?.email ?? ''} readOnly />
            </Field>
          </div>

          {/* Bio */}
          <Field label="Bio" htmlFor="s-bio" helper="A brief description shown on your portfolio">
            <Textarea
              id="s-bio"
              name="bio"
              value={formData.bio}
              onChange={handleChange}
              placeholder="Tell us about yourself…"
              rows={3}
            />
          </Field>

          {/* Location + Website */}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Location" htmlFor="s-location">
              <Input
                id="s-location"
                name="location"
                value={formData.location}
                onChange={handleChange}
                placeholder="Mumbai, India"
              />
            </Field>
            <Field label="Website" htmlFor="s-website">
              <Input
                id="s-website"
                name="website"
                type="url"
                value={formData.website}
                onChange={handleChange}
                placeholder="https://yoursite.com"
              />
            </Field>
          </div>

          {/* GitHub + LinkedIn */}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="GitHub Username" htmlFor="s-github">
              <Input
                id="s-github"
                name="github_username"
                value={formData.github_username}
                onChange={handleChange}
                placeholder="octocat"
              />
            </Field>
            <Field label="LinkedIn URL" htmlFor="s-linkedin">
              <Input
                id="s-linkedin"
                name="linkedin_url"
                type="url"
                value={formData.linkedin_url}
                onChange={handleChange}
                placeholder="https://linkedin.com/in/you"
              />
            </Field>
          </div>

          {/* Avatar URL */}
          <Field label="Avatar URL" htmlFor="s-avatar" helper="Paste a direct image URL to use as your profile photo">
            <Input
              id="s-avatar"
              name="avatar_url"
              type="url"
              value={formData.avatar_url}
              onChange={handleChange}
              placeholder="https://example.com/avatar.jpg"
            />
          </Field>

          {/* Public toggle */}
          <label className="flex items-center gap-3 cursor-pointer group">
            <input
              type="checkbox"
              id="s-public"
              name="is_public"
              checked={formData.is_public}
              onChange={handleChange}
              className="h-4 w-4 rounded border-input text-primary focus:ring-primary/30 cursor-pointer"
            />
            <div>
              <span className="text-sm font-medium group-hover:text-foreground">Make profile public</span>
              <p className="text-xs text-muted-foreground mt-0.5">Allow anyone with the link to view your portfolio</p>
            </div>
          </label>

          <Button type="submit" disabled={saving} size="sm">
            <Save className="h-3.5 w-3.5" aria-hidden />
            {saving ? 'Saving…' : 'Save Profile'}
          </Button>
        </form>
      </Section>

      {/* ── Change password ── */}
      <Section
        icon={Lock}
        title="Change Password"
        description="Use a strong password that you don't use elsewhere"
      >
        <form onSubmit={handlePasswordSubmit} className="space-y-4 max-w-sm">
          <PasswordField
            id="s-pw-current"
            label="Current Password"
            value={pwForm.current_password}
            onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })}
            placeholder="Enter current password"
            required
          />
          <PasswordField
            id="s-pw-new"
            label="New Password"
            value={pwForm.new_password}
            onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })}
            placeholder="At least 8 characters"
            required
          />
          <PasswordField
            id="s-pw-confirm"
            label="Confirm New Password"
            value={pwForm.confirm_password}
            onChange={(e) => setPwForm({ ...pwForm, confirm_password: e.target.value })}
            placeholder="Repeat new password"
            required
          />
          {pwForm.confirm_password && pwForm.new_password !== pwForm.confirm_password && (
            <p className="field-error" role="alert">
              <AlertCircle className="h-3 w-3 shrink-0" aria-hidden />
              Passwords do not match
            </p>
          )}
          <Button type="submit" size="sm" disabled={changePasswordMutation.isPending}>
            <Lock className="h-3.5 w-3.5" aria-hidden />
            {changePasswordMutation.isPending ? 'Updating…' : 'Update Password'}
          </Button>
        </form>
      </Section>

      {/* ── Portfolio ── */}
      <Card>
        <CardHeader>
          <CardTitle>Public Portfolio</CardTitle>
          <CardDescription>
            Generate a shareable link that showcases your entire coding journey to recruiters and peers.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {portfolioUrl ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2 p-3 bg-secondary rounded-lg border border-border">
                <code className="flex-1 text-sm font-mono truncate text-foreground">
                  {typeof window !== 'undefined' ? window.location.origin : ''}
                  {portfolioUrl}
                </code>
                <button
                  onClick={handleCopyUrl}
                  className="shrink-0 p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-card transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label="Copy portfolio URL"
                >
                  {copied
                    ? <Check className="h-4 w-4 text-emerald-500" aria-hidden />
                    : <Copy className="h-4 w-4" aria-hidden />
                  }
                </button>
              </div>
              <div className="flex gap-3">
                <Button size="sm" onClick={handleGeneratePortfolio}>
                  <RefreshIcon />
                  Regenerate
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.open(portfolioUrl, '_blank', 'noopener,noreferrer')}
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                  View Portfolio
                </Button>
              </div>
            </div>
          ) : (
            <Button size="sm" onClick={handleGeneratePortfolio}>
              Generate Portfolio
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

/* micro icon helper to avoid importing RefreshCw just for one usage */
function RefreshIcon() {
  return (
    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
      <path d="M3 3v5h5"/>
    </svg>
  )
}
