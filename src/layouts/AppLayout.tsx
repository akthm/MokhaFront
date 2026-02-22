import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import HamburgerButton from '../components/HamburgerButton'
import Sidebar from '../components/Sidebar'
import ThemeToggle from '../components/ThemeToggle'
import { useBFFAuth } from '../auth/BFFAuthProvider'
import { ToastContainer } from 'react-toastify'


export default function AppLayout() {
const [open, setOpen] = useState(false)
const { user } = useBFFAuth()
const username = user?.username || user?.email || 'User'


// Close the drawer on desktop widths
useEffect(() => {
const mq = window.matchMedia('(min-width: 1024px)') // lg
const onChange = () => setOpen(false)
mq.addEventListener('change', onChange)
return () => mq.removeEventListener('change', onChange)
}, [])


return (
<div className="min-h-screen bg-neutral-100 text-neutral-900 dark:bg-black dark:text-white">
{/* Mobile top bar */}
<header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-3 py-2 border-b border-neutral-200 dark:border-neutral-800 bg-white/80 dark:bg-neutral-950/80 backdrop-blur">
<div className="flex items-center">
<HamburgerButton open={open} onToggle={() => setOpen(v => !v)} />
<h1 className="ml-2 text-lg font-semibold">Welcome {username}</h1>
</div>
<ThemeToggle />
</header>


{/* Shell */}
<div className="flex">
<ToastContainer position="top-right" autoClose={3000} hideProgressBar={false} newestOnTop={false} closeOnClick rtl={false} pauseOnFocusLoss draggable pauseOnHover theme="colored"/>
{/* Sidebar */}
<Sidebar open={open} onClose={() => setOpen(false)} />


{/* Main */}
<main className="flex-1 min-w-0 p-3 lg:p-6">
<Outlet />
</main>
</div>
</div>
)
}