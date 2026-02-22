import { Routes, Route, Navigate } from 'react-router-dom'
import { RequireAuth } from './components/RequireAuth'
import AppLayout from './layouts/AppLayout'
import Dashboard from './pages/Dashboard'
import Reports from './pages/Reports'
import Settings from './pages/Settings'
import Patients from './pages/Patients'
import { useEffect } from 'react'


export default function App() {
    useEffect(() => {
        console.log('[App] Mounted')
        return () => console.log('[App] Unmounted')
    }, [])
    
    return (
        <Routes>
            <Route element={<RequireAuth><AppLayout /></RequireAuth>}>
                <Route index element={<Dashboard />} />
                <Route path="patients" element={<Patients />} />
                <Route path="reports" element={<Reports />} />
                <Route path="settings" element={<Settings />} />
                <Route path="*" element={<Navigate to="." replace />} />
            </Route>
        </Routes >
    )
}