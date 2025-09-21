import React from "react";

/**
 * Reusable component to render a single day of appointments with an expandable view.
 * Behavior:
 * - Collapsed (default):
 *    - If the date is NOT today → show first 3 appointments (by start time).
 *    - If the date IS today → show the closest appointment (in-progress or next upcoming)
 *      and the next 3 after it (max 4 total, if available).
 * - Expanded: show ALL appointments with an indicator arrow at the closest appointment
 *   (in-progress takes precedence over upcoming). The indicator is also shown in
 *   collapsed-today mode next to the closest item.
 *
 * Tailwind-ready & dark-mode friendly (expects `darkMode: 'class'` in tailwind.config.js).
 */

// ----------------------- Types -----------------------
export type Appointment = {
  id: string | number;
  title: string;
  start: string | Date; // ISO or Date
  end: string | Date;   // ISO or Date
  patient?: string;
  location?: string;
};

export type DayAppointmentsProps = {
  date: string | Date;
  appointments: Appointment[];
  /** start expanded? */
  defaultExpanded?: boolean;
  /** how many to show when collapsed on non-today dates */
  maxCollapsed?: number; // default 3
  /** override the current time (useful for tests) */
  now?: Date;
  /** callback when user toggles expand/collapse */
  onToggleExpanded?: (expanded: boolean) => void;
};

// ----------------------- Helpers -----------------------
const asDate = (d: string | Date) => (d instanceof Date ? d : new Date(d));
const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

function sortByStart(appointments: Appointment[]): Appointment[] {
  return [...appointments].sort((a, b) => asDate(a.start).getTime() - asDate(b.start).getTime());
}

function getStatus(appt: Appointment, now: Date): "past" | "inprogress" | "upcoming" {
  const s = asDate(appt.start).getTime();
  const e = asDate(appt.end).getTime();
  const n = now.getTime();
  if (n >= s && n < e) return "inprogress";
  if (n < s) return "upcoming";
  return "past";
}

function formatTimeRange(start: Date, end: Date) {
  const opts: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit" };
  return `${start.toLocaleTimeString([], opts)} – ${end.toLocaleTimeString([], opts)}`;
}

/** Find the closest appointment for today: in-progress first, else nearest future by start. */
function findClosestToday(appointments: Appointment[], now: Date | undefined): Appointment | null {
  if (!now) return null;
  // prefer in-progress
  const inProg = appointments.find((a) => getStatus(a, now) === "inprogress");
  if (inProg) return inProg;
  // else the nearest upcoming by start time
  const ups = appointments.filter((a) => getStatus(a, now) === "upcoming");
  if (ups.length === 0) return null;
  return sortByStart(ups)[0] ?? null;
}

// ----------------------- UI -----------------------
export function DayAppointments({
  date,
  appointments,
  defaultExpanded = false,
  maxCollapsed = 3,
  now: nowProp,
  onToggleExpanded,
}: DayAppointmentsProps) {
  const [expanded, setExpanded] = React.useState(defaultExpanded);
  const onToggle = () => {
    const next = !expanded;
    setExpanded(next);
    onToggleExpanded?.(next);
  };

  const day = asDate(date);
  const now = nowProp ?? new Date();

  const isToday = sameDay(day, now);
  const ordered = React.useMemo(() => sortByStart(appointments), [appointments]);

  // derive closest for today
  const closest = isToday ? findClosestToday(ordered, now) : null;

  // Derive visible list in collapsed state
  let visible: Appointment[] = ordered;
  if (!expanded) {
    if (!isToday) {
      visible = ordered.slice(0, maxCollapsed);
    } else {
      if (!closest) {
        // if no future or in-progress items exist today, show the last 3 past (or fewer)
        const past = ordered.filter((a) => getStatus(a, now) === "past");
        visible = past.slice(-maxCollapsed);
      } else {
        const idx = ordered.findIndex((a) => a.id === closest.id);
        visible = ordered.slice(idx, idx + (maxCollapsed + 1)); // closest + 3 next
      }
    }
  }

  const showIndicatorForId = closest?.id ?? null;

  return (
    <section className="w-full rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-zinc-700 dark:bg-zinc-900">
      <header className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold text-gray-900 dark:text-zinc-100">
            {day.toLocaleDateString(undefined, { weekday: "long", year: "numeric", month: "short", day: "numeric" })}
          </h3>
          <p className="text-xs text-gray-500 dark:text-zinc-400">{appointments.length} appointments</p>
        </div>
        <button
          type="button"
          onClick={onToggle}
          className="rounded-xl border border-gray-300 px-3 py-1.5 text-sm shadow-sm hover:bg-gray-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
          aria-expanded={expanded}
        >
          {expanded ? "Show Less" : "Show All"}
        </button>
      </header>

      <ul className="space-y-2">
        {visible.map((a) => {
          const start = asDate(a.start);
          const end = asDate(a.end);
          const status = getStatus(a, now);
          const isClosest = showIndicatorForId === a.id && (expanded || isToday);

          return (
            <li key={a.id} className="relative">
              {/* indicator arrow */}
              {isClosest && (
                <div className="absolute -left-2 top-1/2 -translate-y-1/2">
                  <div className="h-0 w-0 border-y-8 border-r-8 border-y-transparent border-r-blue-500" />
                </div>
              )}

              <div className="flex items-start gap-3 rounded-xl border border-gray-200 bg-white p-3 shadow-sm dark:border-zinc-700 dark:bg-zinc-800">
                <div className="min-w-[120px] text-sm font-medium text-gray-900 dark:text-zinc-100">
                  {formatTimeRange(start, end)}
                </div>
                <div className="flex-1">
                  <div className="text-sm text-gray-800 dark:text-zinc-100">{a.title}</div>
                  {a.patient && (
                    <div className="text-xs text-gray-500 dark:text-zinc-400">{a.patient}</div>
                  )}
                  {a.location && (
                    <div className="text-xs text-gray-500 dark:text-zinc-400">{a.location}</div>
                  )}
                </div>
                <StatusBadge status={status} />
              </div>
            </li>
          );
        })}
      </ul>

      {/* Footer hint when collapsed */}
      {!expanded && ordered.length > visible.length && (
        <div className="mt-3 text-center text-xs text-gray-500 dark:text-zinc-400">
          {ordered.length - visible.length} more hidden — click "Show All"
        </div>
      )}
    </section>
  );
}

function StatusBadge({ status }: { status: ReturnType<typeof getStatus> }) {
  const map = {
    past: {
      text: "Past",
      cls: "bg-gray-100 text-gray-700 dark:bg-zinc-700 dark:text-zinc-200",
    },
    inprogress: {
      text: "In progress",
      cls: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
    },
    upcoming: {
      text: "Upcoming",
      cls: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
    },
  } as const;
  return (
    <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${map[status].cls}`}>
      {map[status].text}
    </span>
  );
}

// ----------------------- Demo (optional) -----------------------
// Remove this demo section when integrating in your app.
export default function DemoDayAppointments() {
  const today = new Date();
  // make a synthetic set covering past, in-progress, upcoming
  const base = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 8, 0, 0, 0);
  const mk = (h: number, m: number) => new Date(base.getFullYear(), base.getMonth(), base.getDate(), h, m);

  const sample: Appointment[] = [
    { id: 1, title: "Check-up – Cohen", start: mk(8, 0), end: mk(8, 30), patient: "Yael Cohen" },
    { id: 2, title: "Physio – Levi", start: mk(9, 0), end: mk(9, 30), patient: "Amir Levi" },
    { id: 3, title: "Dental – Mor", start: mk(9, 30), end: mk(10, 0), patient: "Dana Mor" },
    { id: 4, title: "Consult – Avital", start: mk(10, 30), end: mk(11, 0), patient: "Eran Avital" },
    { id: 5, title: "Follow-up – Azulay", start: mk(12, 0), end: mk(12, 30), patient: "Lior Azulay" },
    { id: 6, title: "ENT – Katz", start: mk(14, 0), end: mk(14, 30), patient: "Noa Katz" },
    { id: 7, title: "XR – David", start: mk(16, 0), end: mk(16, 30), patient: "Rina David" },
  ];

  return (
    <div className="min-h-screen bg-gray-50 p-6 dark:bg-zinc-950">
      <div className="mx-auto max-w-2xl">
        <DayAppointments date={today} appointments={sample} />
      </div>
    </div>
  );
}
