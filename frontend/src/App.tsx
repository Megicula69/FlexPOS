import { Navigate, Route, Routes } from 'react-router-dom'
import { Dashboard } from '@/features/dashboard/Dashboard'
import { DashboardLayout } from '@/layouts/DashboardLayout'

export function App() {
  return (
    <Routes>
      <Route element={<DashboardLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="system" element={<Dashboard detailed />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
