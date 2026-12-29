import { useState } from 'react'
import { Activity, ChevronRight, LayoutGrid, Moon, PanelLeft, ScanBarcode, Sun } from 'lucide-react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Button } from '@/components/ui/button'

const navigation = [
  { to: '/', label: 'Overview', icon: LayoutGrid },
  { to: '/system', label: 'System status', icon: Activity },
]

export function DashboardLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const [dark, setDark] = useState(document.documentElement.classList.contains('dark'))
  const { pathname } = useLocation()
  const page = navigation.find(({ to }) => to === pathname)?.label ?? 'Overview'

  function switchTheme() {
    const next = !dark
    document.documentElement.classList.toggle('dark', next)
    localStorage.setItem('dark', String(next))
    setDark(next)
  }

  return (
    <div className="app-shell" data-collapsed={collapsed}>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <aside className="sidebar">
        <Link to="/" className="brand" aria-label="FlexPOS overview">
          <span className="brand-mark"><ScanBarcode size={23} aria-hidden="true" /></span>
          <span className="sidebar-label">FlexPOS</span>
        </Link>
        <nav id="main-navigation" aria-label="Main navigation" className="side-nav">
          {navigation.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end aria-label={label} title={label}>
              <Icon size={19} aria-hidden="true" />
              <span className="sidebar-label">{label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="main-column">
        <header className="topbar">
          <div className="topbar-start">
            <Button
              variant="ghost"
              className="sidebar-toggle"
              aria-label={collapsed ? 'Expand navigation' : 'Collapse navigation'}
              aria-expanded={!collapsed}
              aria-controls="main-navigation"
              onClick={() => setCollapsed(!collapsed)}
            >
              <PanelLeft size={19} aria-hidden="true" />
            </Button>
            <nav className="breadcrumbs" aria-label="Breadcrumb">
              <Link to="/">FlexPOS</Link>
              <ChevronRight size={14} aria-hidden="true" />
              <span aria-current="page">{page}</span>
            </nav>
          </div>
          <Button variant="secondary" aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} onClick={switchTheme}>
            {dark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
          </Button>
        </header>
        <main id="main-content" tabIndex={-1} className="page">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
