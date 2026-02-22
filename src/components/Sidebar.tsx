import { NavLink } from 'react-router-dom'
import { useBFFAuth } from '../auth/BFFAuthProvider'


type Props = { open: boolean; onClose: () => void }
export default function Sidebar({ open, onClose }: Props) {
    const { logout } = useBFFAuth();
return (
<>
{/* Backdrop on mobile */}
<div
onClick={onClose}
className={`lg:hidden fixed inset-0 z-30 bg-black/30 transition-opacity ${open ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
/>


<aside
id="app-drawer"
className={`fixed z-40 inset-y-0 left-0 w-72 bg-white dark:bg-neutral-950 border-r border-neutral-200 dark:border-neutral-800 transform transition-transform lg:static lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}
>
<div className="h-14 hidden lg:flex items-center px-4 border-b border-neutral-200 dark:border-neutral-800">
<span className="text-lg font-semibold">Dashboard</span>
</div>


        <nav className="p-3 space-y-1">
            <NavItem to="/" label="Overview" onNavigate={onClose} />
            <NavItem to="/patients" label="Patients" onNavigate={onClose} />
            <NavItem to="/reports" label="Reports" onNavigate={onClose} />
            <NavItem to="/settings" label="Settings" onNavigate={onClose} />
            <button
              onClick={() => logout()}
              className="w-full text-left block rounded-lg px-3 py-2 text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100/70 dark:hover:bg-neutral-900/70 transition-colors"
            >
              Logout
            </button>
        </nav>
<div className="mt-auto p-3 text-xs text-neutral-500">v1.0</div>
</aside>
</>
)
}


function NavItem({ to, label, onNavigate }: { to: string; label: string; onNavigate: () => void }) {
return (
<NavLink
to={to}
onClick={onNavigate}
className={({ isActive }) =>
`block rounded-lg px-3 py-2 text-sm font-medium transition-colors
${isActive ? 'bg-neutral-100 dark:bg-neutral-900 text-neutral-900 dark:text-white' : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100/70 dark:hover:bg-neutral-900/70'}`
}
>
{label}
</NavLink>
)
}