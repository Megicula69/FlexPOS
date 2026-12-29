import { z } from 'zod'

const configuredUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'
const apiUrl = z.url({ protocol: /^https?$/ })
  .transform((value) => new URL(value))
  .refine((url) => !url.username && !url.password && !url.search && !url.hash)
  .safeParse(configuredUrl)
const errorResponse = z.object({
  error: z.object({ code: z.string(), message: z.string() }),
})

export class ApiError extends Error {
  constructor(public readonly status: number, public readonly code: string) {
    super(code)
  }
}

export function apiEndpoint(path: string): string | undefined {
  if (apiUrl.success) {
    return apiUrl.data.href.replace(/\/+$/, '') + path
  }
}

export async function getApi<T>(path: string, schema: z.ZodType<T>, signal: AbortSignal): Promise<T> {
  const url = apiEndpoint(path)
  if (!url) {
    throw new ApiError(0, 'invalid_api_url')
  }

  const response = await fetch(url, {
    headers: { Accept: 'application/json' },
    cache: 'no-store',
    signal: AbortSignal.any([signal, AbortSignal.timeout(8_000)]),
  })
  const body: unknown = await response.json().catch(() => undefined)
  if (!response.ok) {
    const result = errorResponse.safeParse(body)
    throw new ApiError(response.status, result.success ? result.data.error.code : 'unexpected_response')
  }

  return schema.parse(body)
}
