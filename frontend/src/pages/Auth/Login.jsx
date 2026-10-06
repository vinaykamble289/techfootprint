import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import { authApi } from '../../services/authApi'
import { useAuthStore } from '../../stores/authStore'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { usePageTitle } from '../../hooks/usePageTitle'
import toast from 'react-hot-toast'
import { Eye, EyeOff, AlertCircle } from 'lucide-react'
import { useState } from 'react'

export default function Login() {
  const navigate = useNavigate()
  const { setAuth } = useAuthStore()
  const [showPassword, setShowPassword] = useState(false)
  usePageTitle('Sign in')

  const { register, handleSubmit, formState: { errors } } = useForm()

  const loginMutation = useMutation({
    mutationFn: ({ username, password }) => authApi.login(username, password),
    onSuccess: async (data) => {
      setAuth(null, data.access_token)
      try {
        const userData = await authApi.getCurrentUser()
        setAuth(userData, data.access_token)
        toast.success('Welcome back!')

        if (userData.role === 'super_admin') {
          navigate('/admin')
        } else if (userData.role === 'faculty') {
          navigate('/faculty')
        } else if (userData.role === 'management' || userData.role === 'dept_admin') {
          navigate('/management')
        } else {
          navigate('/dashboard')
        }
      } catch {
        toast.error('Failed to load user data')
      }
    },
    onError: (error) => {
      toast.error(error.response?.data?.detail ?? 'Invalid credentials')
    },
  })

  const onSubmit = (data) => loginMutation.mutate(data)

  return (
    <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden animate-fade-in-scale">
      {/* Card header */}
      <div className="px-8 pt-8 pb-6 border-b border-border">
        <h1 className="text-xl font-semibold tracking-tight">Sign in</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Enter your credentials to access your account
        </p>
      </div>

      {/* Form */}
      <div className="px-8 py-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>

          {/* Username */}
          <div>
            <label htmlFor="login-username" className="field-label">
              Username
            </label>
            <Input
              id="login-username"
              {...register('username', { required: 'Username is required' })}
              placeholder="your_username"
              autoComplete="username"
              autoFocus
              aria-describedby={errors.username ? 'username-error' : undefined}
              aria-invalid={!!errors.username}
            />
            {errors.username && (
              <p id="username-error" className="field-error" role="alert">
                <AlertCircle className="h-3 w-3 shrink-0" aria-hidden />
                {errors.username.message}
              </p>
            )}
          </div>

          {/* Password */}
          <div>
            <label htmlFor="login-password" className="field-label">
              Password
            </label>
            <div className="relative">
              <Input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                {...register('password', { required: 'Password is required' })}
                placeholder="Enter your password"
                autoComplete="current-password"
                className="pr-10"
                aria-describedby={errors.password ? 'password-error' : undefined}
                aria-invalid={!!errors.password}
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 rounded text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword
                  ? <EyeOff className="h-4 w-4" aria-hidden />
                  : <Eye    className="h-4 w-4" aria-hidden />
                }
              </button>
            </div>
            {errors.password && (
              <p id="password-error" className="field-error" role="alert">
                <AlertCircle className="h-3 w-3 shrink-0" aria-hidden />
                {errors.password.message}
              </p>
            )}
          </div>

          {/* Server error */}
          {loginMutation.isError && (
            <div
              className="flex items-start gap-2.5 p-3 rounded-lg bg-destructive/8 border border-destructive/20 text-destructive text-sm"
              role="alert"
            >
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" aria-hidden />
              <p>{loginMutation.error?.response?.data?.detail ?? 'Sign in failed. Please check your credentials.'}</p>
            </div>
          )}

          <Button
            type="submit"
            className="w-full"
            size="lg"
            disabled={loginMutation.isPending}
          >
            {loginMutation.isPending ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
      </div>

      {/* Footer note */}
      <div className="px-8 pb-6 text-center">
        <p className="text-xs text-muted-foreground leading-relaxed">
          Accounts are created by your college administrator or faculty.
          <br />Contact your institution if you need access.
        </p>
      </div>
    </div>
  )
}
