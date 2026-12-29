import { useQuery } from '@tanstack/react-query'
import { z } from 'zod'
import { ApiError, getApi } from '@/lib/api'

export const readinessPath = '/api/v1/health/ready'
const readiness = z.object({ status: z.literal('ok'), database: z.literal('ok') })

export type ServiceState = 'checking' | 'online' | 'offline' | 'unknown'

export const serviceLabels: Record<ServiceState, string> = {
  checking: 'Checking',
  online: 'Online',
  offline: 'Unavailable',
  unknown: 'Unknown',
}

export function useSystemHealth() {
  const check = useQuery({
    queryKey: ['system-readiness'],
    queryFn: ({ signal }) => getApi(readinessPath, readiness, signal),
    retry: false,
    staleTime: 15_000,
    refetchOnWindowFocus: true,
  })
  const checking = check.isPending
  const databaseFailure = check.error instanceof ApiError &&
    check.error.status === 503 && check.error.code === 'database_unavailable'
  const verified = check.isSuccess
  const api: ServiceState = checking ? 'checking' : verified || databaseFailure ? 'online' : 'unknown'
  const database: ServiceState = checking ? 'checking' : verified ? 'online' : databaseFailure ? 'offline' : 'unknown'

  return {
    api,
    database,
    checking,
    refreshing: check.isFetching,
    refresh: check.refetch,
    configurationError: check.error instanceof ApiError && check.error.code === 'invalid_api_url',
  }
}
