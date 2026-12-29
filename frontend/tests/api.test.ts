import { expect, test, vi } from 'vitest'
import { z } from 'zod'

test('a malformed API URL produces a configuration error without a request', async () => {
  const fetch = vi.fn()
  vi.stubGlobal('fetch', fetch)
  vi.stubEnv('VITE_API_URL', 'not a URL')
  const { apiEndpoint, getApi } = await import('@/lib/api')

  expect(apiEndpoint('/api/v1/health/ready')).toBeUndefined()
  await expect(getApi('/api/v1/health/ready', z.unknown(), new AbortController().signal))
    .rejects.toMatchObject({ code: 'invalid_api_url' })
  expect(fetch).not.toHaveBeenCalled()
})
