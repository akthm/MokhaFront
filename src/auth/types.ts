export type User = {
id: number
username: string
role: string
}

export type DashboardPayload = {
patients: any[]
appointments: any[]
selected_date: string
is_admin: boolean
user: User
today_date: string
tomorrow_date: string
now_time: string
}