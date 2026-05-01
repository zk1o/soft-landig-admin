import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AppProvider } from './context/AppContext'
import { Layout } from './components/Layout'
import { Dashboard } from './pages/Dashboard'
import { Notifications } from './pages/Notifications'
import { Licenses } from './pages/Licenses'
import { MarketRules } from './pages/MarketRules'
import { Users } from './pages/Users'
import { Companies } from './pages/Companies'
import { Requests } from './pages/Requests'
import { Stages } from './pages/Stages'
import { Settings } from './pages/Settings'
// Placeholder components for pages until we build them
export function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="users" element={<Users />} />
            <Route path="companies" element={<Companies />} />
            <Route path="requests" element={<Requests />} />
            <Route path="stages" element={<Stages />} />
            <Route path="licenses" element={<Licenses />} />
            <Route path="market-rules" element={<MarketRules />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AppProvider>
  )
}
