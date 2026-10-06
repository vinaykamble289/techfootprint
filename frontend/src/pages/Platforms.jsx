import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { platformApi } from '../services/platformApi'
import { PlatformCard } from '../components/PlatformCard'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Input'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/Card'
import PageHeader from '../components/ui/PageHeader'
import EmptyState from '../components/ui/EmptyState'
import { usePageTitle } from '../hooks/usePageTitle'
import toast from 'react-hot-toast'
import { Plus, X, LinkIcon, AlertCircle } from 'lucide-react'

export default function Platforms() {
  const [showForm, setShowForm] = useState(false)
  usePageTitle('Platforms')
  const queryClient = useQueryClient()
  const { register, handleSubmit, reset, formState: { errors } } = useForm()

  const { data: connectedPlatforms, isLoading } = useQuery({
    queryKey: ['platforms'],
    queryFn: platformApi.getConnectedPlatforms,
  })

  const { data: availablePlatforms } = useQuery({
    queryKey: ['available-platforms'],
    queryFn: platformApi.getAvailablePlatforms,
  })

  const connectMutation = useMutation({
    mutationFn: platformApi.connectPlatform,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['platforms'] })
      toast.success('Platform connected')
      reset()
      setShowForm(false)
    },
    onError: (error) => {
      toast.error(error.response?.data?.detail ?? 'Failed to connect platform')
    },
  })

  const syncMutation = useMutation({
    mutationFn: platformApi.syncPlatform,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['platforms'] })
      queryClient.invalidateQueries({ queryKey: ['analytics'] })
      toast.success('Sync started')
    },
    onError: () => toast.error('Failed to sync platform'),
  })

  const disconnectMutation = useMutation({
    mutationFn: platformApi.disconnectPlatform,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['platforms'] })
      toast.success('Platform disconnected')
    },
    onError: () => toast.error('Failed to disconnect platform'),
  })

  const onSubmit = (data) => connectMutation.mutate(data)

  const isEmpty = !isLoading && (!connectedPlatforms || connectedPlatforms.length === 0)

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Platforms"
        description="Connect your coding accounts to sync your progress automatically"
      >
        <Button size="sm" onClick={() => setShowForm((v) => !v)} aria-expanded={showForm}>
          {showForm ? (
            <><X className="h-3.5 w-3.5" aria-hidden />Cancel</>
          ) : (
            <><Plus className="h-3.5 w-3.5" aria-hidden />Connect Platform</>
          )}
        </Button>
      </PageHeader>

      {/* Connect form — inline slide-in */}
      {showForm && (
        <Card className="animate-fade-in-scale border-primary/20">
          <CardHeader>
            <CardTitle>Connect a Platform</CardTitle>
            <CardDescription>Enter your username on the platform you want to connect.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                {/* Platform select */}
                <div>
                  <label htmlFor="cf-platform" className="field-label">Platform</label>
                  <Select
                    id="cf-platform"
                    {...register('platform_name', { required: 'Select a platform' })}
                    aria-invalid={!!errors.platform_name}
                  >
                    <option value="">Select platform…</option>
                    {availablePlatforms?.platforms?.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </Select>
                  {errors.platform_name && (
                    <p className="field-error" role="alert">
                      <AlertCircle className="h-3 w-3 shrink-0" aria-hidden />
                      {errors.platform_name.message}
                    </p>
                  )}
                </div>

                {/* Username */}
                <div>
                  <label htmlFor="cf-username" className="field-label">Username</label>
                  <Input
                    id="cf-username"
                    {...register('platform_username', { required: 'Username is required' })}
                    placeholder="Your username on this platform"
                    aria-invalid={!!errors.platform_username}
                  />
                  {errors.platform_username && (
                    <p className="field-error" role="alert">
                      <AlertCircle className="h-3 w-3 shrink-0" aria-hidden />
                      {errors.platform_username.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex gap-2 pt-1">
                <Button type="submit" size="sm" disabled={connectMutation.isPending}>
                  {connectMutation.isPending ? 'Connecting…' : 'Connect'}
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => { setShowForm(false); reset() }}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Platform grid */}
      {isLoading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-48 skeleton rounded-xl" />
          ))}
        </div>
      ) : isEmpty ? (
        <div className="bi-section">
          <EmptyState
            icon={LinkIcon}
            title="No platforms connected"
            message="Connect LeetCode, Codeforces, CodeChef, GitHub and more to start tracking your progress in one place."
            action={
              <Button size="sm" onClick={() => setShowForm(true)}>
                <Plus className="h-3.5 w-3.5" aria-hidden />
                Connect your first platform
              </Button>
            }
          />
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {connectedPlatforms.map((platform) => (
            <PlatformCard
              key={platform.id}
              platform={platform}
              onSync={syncMutation.mutate}
              onDisconnect={disconnectMutation.mutate}
              isLoading={syncMutation.isPending || disconnectMutation.isPending}
            />
          ))}
        </div>
      )}
    </div>
  )
}
