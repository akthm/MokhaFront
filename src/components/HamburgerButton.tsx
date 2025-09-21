import clsx from 'clsx'


type Props = { open?: boolean; onToggle?: () => void }
export default function HamburgerButton({ open, onToggle }: Props) {
return (
<button
type="button"
aria-label="Toggle navigation menu"
aria-expanded={open}
aria-controls="app-drawer"
onClick={onToggle}
className="p-2 rounded-md focus:outline-none focus:ring-2 focus:ring-brand"
>
<span className="sr-only">Menu</span>
<div className="space-y-1.5">
<span className={clsx('block h-0.5 w-6 bg-current rounded transition', open && 'translate-y-2 rotate-45')}/>
<span className={clsx('block h-0.5 w-6 bg-current rounded transition', open && 'opacity-0')}/>
<span className={clsx('block h-0.5 w-6 bg-current rounded transition', open && '-translate-y-2 -rotate-45')}/>
</div>
</button>
)
}