import type { ReactNode } from 'react'
import { Activity, ArrowDownRight, ArrowRight, ArrowUpRight, CodeXml, Database, RefreshCw, Server } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { apiEndpoint } from '@/lib/api'
import { readinessPath, serviceLabels, useSystemHealth, type ServiceState } from './use-system-health'

function Status({ state }: { state: ServiceState }) {
  return <span className="status" data-state={state}>{serviceLabels[state]}</span>
}

function ServiceCard({ icon, title, description, state }: {
  icon: ReactNode
  title: string
  description: string
  state: ServiceState
}) {
  return (
    <article className="service-card">
      <div className="service-top">
        <span className="service-icon">{icon}</span>
        <Status state={state} />
      </div>
      <h3>{title}</h3>
      <p>{description}</p>
    </article>
  )
}

export function Dashboard({ detailed = false }: { detailed?: boolean }) {
  const { api, database, checking, refreshing, refresh, configurationError } = useSystemHealth()
  const online = api === 'online' && database === 'online'
  const title = detailed ? 'System status' : 'Overview'
  const message = checking ? 'Checking services…' : online ? 'Your local stack is ready' :
    database === 'offline' ? 'PostgreSQL is unavailable' : 'Could not verify system status'
  const hint = checking ? 'Connecting to the FlexPOS API.' : online ?
    'The dashboard can reach the API, and the API can reach PostgreSQL.' :
    database === 'offline' ? 'The API responded but could not connect to PostgreSQL.' :
    configurationError ? 'Set VITE_API_URL to a valid HTTP or HTTPS URL and restart Vite.' :
    'Check that the API is running and that this frontend origin is allowed.'
  const docs = apiEndpoint('/docs')

  return (
    <>
      <div className="page-heading">
        <div>
          <h1>{title}</h1>
          <p>{detailed ? 'Inspect the live connection between the API and database.' : 'Monitor your FlexPOS development environment.'}</p>
        </div>
        <Button variant="secondary" onClick={() => void refresh()} disabled={refreshing}>
          <RefreshCw size={16} className={refreshing ? 'spinning' : undefined} aria-hidden="true" />
          Refresh status
        </Button>
      </div>

      <section className="summary" aria-label="Readiness summary">
        <div className="summary-copy">
          <div className="summary-status"><Activity size={16} aria-hidden="true" /> Local environment</div>
          <div role="status" aria-atomic="true">
            <h2>{message}</h2>
            <p>{hint}</p>
          </div>
          {detailed ? (
            <code className="endpoint">GET {readinessPath}</code>
          ) : (
            <Link className="summary-link" to="/system">View system status <ArrowRight size={16} aria-hidden="true" /></Link>
          )}
        </div>
        <div className="summary-art" aria-hidden="true">
          <Server size={38} strokeWidth={1.5} />
          <ArrowDownRight size={28} strokeWidth={1.5} />
          <Database size={38} strokeWidth={1.5} />
        </div>
      </section>

      <section className="services" aria-labelledby="service-heading" aria-busy={checking}>
        <h2 id="service-heading">Service health</h2>
        <div className="service-grid">
          <ServiceCard icon={<Server size={20} aria-hidden="true" />} title="FastAPI"
            description={api === 'online' ? 'Responding to readiness requests.' : 'Readiness endpoint for the FlexPOS API.'} state={api} />
          <ServiceCard icon={<Database size={20} aria-hidden="true" />} title="PostgreSQL"
            description={database === 'online' ? 'Responding through the application database role.' : 'Database connection checked through the API.'} state={database} />
        </div>
      </section>

      {docs && (
        <a className="resource" href={docs} target="_blank" rel="noreferrer">
          <span className="service-icon"><CodeXml size={20} aria-hidden="true" /></span>
          <span>
            <span className="resource-title">API documentation</span>
            <span className="resource-detail">Explore endpoints and send requests in Swagger UI.</span>
          </span>
          <ArrowUpRight size={19} aria-hidden="true" />
        </a>
      )}
    </>
  )
}
