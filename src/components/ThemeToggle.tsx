import { useEffect, useState } from 'react'


export default function ThemeToggle() {
const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'))


useEffect(() => {
document.documentElement.classList.toggle('dark', isDark)
}, [isDark])


return (
<button
type="button"
onClick={() => setIsDark(v => !v)}
className="px-3 py-1.5 text-sm rounded-md border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-900"
aria-pressed={isDark}
>
{isDark ? 'Light' : 'Dark'}
</button>
)
}