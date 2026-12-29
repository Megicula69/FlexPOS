import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { expect, test, vi } from 'vitest'
import { App } from '@/App'

function renderApp(path = '/') {
  const cache = new QueryClient({ defaultOptions: { queries: { gcTime: 0 } } })
  return render(
    <QueryClientProvider client={cache}>
      <MemoryRouter initialEntries={[path]}><App /></MemoryRouter>
    </QueryClientProvider>,
  )
}

function ready() {
  return Response.json({ status: 'ok', database: 'ok' })
}

test('shows the live readiness result and links to the detail route', async () => {
  const fetch = vi.fn(async () => ready())
  vi.stubGlobal('fetch', fetch)
  renderApp()

  expect(screen.getByRole('heading', { name: 'Overview' })).toBeVisible()
  expect(await screen.findByText('Your local stack is ready')).toBeVisible()
  expect(screen.getAllByText('Online')).toHaveLength(2)
  expect(fetch).toHaveBeenCalledWith(expect.stringContaining('/api/v1/health/ready'), expect.anything())
  await userEvent.click(screen.getByRole('link', { name: 'View system status' }))
  expect(screen.getByRole('heading', { name: 'System status', level: 1 })).toBeVisible()
  expect(screen.getByText('GET /api/v1/health/ready')).toBeVisible()
})

test('distinguishes a database failure from an unreachable API', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({
    error: { code: 'database_unavailable', message: 'PostgreSQL is unavailable.' },
  }, { status: 503 })))
  renderApp('/system')

  expect(await screen.findByText('PostgreSQL is unavailable')).toBeVisible()
  const [api, database] = screen.getAllByRole('article')
  expect(within(api).getByText('Online')).toBeVisible()
  expect(within(database).getByText('Unavailable')).toBeVisible()
})

test('can refresh after a network failure', async () => {
  const fetch = vi.fn().mockRejectedValueOnce(new TypeError('Failed to fetch')).mockResolvedValueOnce(ready())
  vi.stubGlobal('fetch', fetch)
  renderApp()

  expect(await screen.findByText('Could not verify system status')).toBeVisible()
  expect(screen.getAllByText('Unknown')).toHaveLength(2)
  await userEvent.click(screen.getByRole('button', { name: 'Refresh status' }))
  expect(await screen.findByText('Your local stack is ready')).toBeVisible()
})

test('shows checking while pending and rejects a malformed success response', async () => {
  let resolve!: (response: Response) => void
  vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((settle) => { resolve = settle })))
  renderApp()

  expect(screen.getByText('Checking services…')).toBeVisible()
  resolve(Response.json({ status: 'ok' }))
  expect(await screen.findByText('Could not verify system status')).toBeVisible()
})

test('toggles navigation and persists the selected theme', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => ready()))
  renderApp()
  await userEvent.click(screen.getByRole('button', { name: 'Collapse navigation' }))
  expect(screen.getByRole('button', { name: 'Expand navigation' })).toHaveAttribute('aria-expanded', 'false')
  await userEvent.click(screen.getByRole('button', { name: 'Switch to dark mode' }))
  expect(document.documentElement).toHaveClass('dark')
  expect(localStorage.getItem('dark')).toBe('true')
  await userEvent.click(screen.getByRole('button', { name: 'Switch to light mode' }))
  expect(document.documentElement).not.toHaveClass('dark')
})
