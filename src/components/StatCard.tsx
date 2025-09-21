import type { ReactNode } from 'react'


type Props = {
title: string
value: string | number
hint?: string
right?: ReactNode
}


export default function StatCard({ title, value, hint, right }: Props) {
return (
<div className="flex-1 min-w-[12rem] rounded-2xl bg-white dark:bg-neutral-950 p-4 shadow-sm border border-neutral-200 dark:border-neutral-800">
<div className="flex items-center justify-between mb-1.5">
<span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">{title}</span>
{right}
</div>
<div className="text-2xl font-semibold">{value}</div>
{hint && <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">{hint}</div>}
</div>
)
}