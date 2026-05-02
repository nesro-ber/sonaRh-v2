import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Calendar as CalendarUI } from "@/components/ui/calendar";
import { useState, useMemo } from "react";
import { useAuth } from "@/store/use-auth";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import {
  usePlanning,
  usePlanningService,
  type LaravelPlanningEvent,
  type LaravelPlanningServiceEmployee,
} from "@/hooks/use-api";

const TYPE_LABELS: Record<string, string> = {
  weekend: 'Week-end',
  conge: 'Congé',
  mission: 'Mission',
  holiday: 'Jour férié',
  ferie: 'Jour férié',
  work: 'Travail',
};

const getColorClass = (type: string) => {
  switch (type) {
    case 'conge':   return 'bg-blue-100 border-blue-300 text-blue-800';
    case 'holiday':
    case 'ferie':   return 'bg-red-100 border-red-300 text-red-800';
    case 'mission': return 'bg-orange-100 border-orange-300 text-orange-800';
    case 'weekend': return 'bg-slate-200 border-slate-300 text-slate-700';
    case 'work':    return 'bg-green-100 border-green-300 text-green-800';
    default:        return 'bg-slate-100 border-slate-300 text-slate-700';
  }
};

/** Expand a planning event (start..end) into all the dates it covers. */
function expandEvent(event: LaravelPlanningEvent): Date[] {
  const out: Date[] = [];
  const [sY, sM, sD] = event.start.split('-').map(Number);
  const [eY, eM, eD] = event.end.split('-').map(Number);
  const start = new Date(sY, sM - 1, sD);
  const end   = new Date(eY, eM - 1, eD);
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    out.push(new Date(d));
  }
  return out;
}

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear()
      && a.getMonth() === b.getMonth()
      && a.getDate() === b.getDate();
}

function toMonthKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

interface User {
  id: number;
  fullName: string;
  firstName?: string;
  lastName?: string;
}

interface Request {
  id: number;
  userId: number;
  type: string;
  status: string;
  description: string;
  createdAt: string;
}

interface Mission {
  id: number;
  userId: number;
  title: string;
  status: string;
  createdAt: string;
}

function getDaysInMonth(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
}

/** Compact 1-2 letter token + colors used inside team-calendar cells. */
const TYPE_BADGE: Record<string, { token: string; bg: string; text: string; cellBg: string }> = {
  mission: { token: 'M', bg: 'bg-orange-500', text: 'text-white',  cellBg: 'bg-orange-50' },
  conge:   { token: 'C', bg: 'bg-blue-500',   text: 'text-white',  cellBg: 'bg-blue-50'   },
  ferie:   { token: 'F', bg: 'bg-red-500',    text: 'text-white',  cellBg: 'bg-red-50'    },
  holiday: { token: 'F', bg: 'bg-red-500',    text: 'text-white',  cellBg: 'bg-red-50'    },
};

/** Returns 'YYYY-MM-DD' for a Date in **local** time (avoids the toISOString UTC shift). */
function toLocalISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function eventCoversDate(ev: LaravelPlanningEvent, iso: string): boolean {
  return ev.start <= iso && iso <= ev.end;
}

function TeamCalendarTable({
  employees,
  feries,
  currentMonth,
}: {
  employees: LaravelPlanningServiceEmployee[];
  feries: LaravelPlanningEvent[];
  currentMonth: Date;
}) {
  const daysInMonth = getDaysInMonth(currentMonth);
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  if (employees.length === 0) {
    return (
      <div className="text-center py-10 text-sm text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
        Aucun employé dans votre service pour ce mois.
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="bg-slate-100 border-b-2 border-slate-300">
            <th className="border border-slate-200 p-2 font-semibold text-left bg-slate-50 sticky left-0 z-10 w-40">
              Employé
            </th>
            {days.map(day => {
              const dt = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
              const dow = dt.getDay(); // 0 = dimanche, 6 = samedi
              const isWeekend = dow === 0 || dow === 6;
              return (
                <th
                  key={day}
                  className={`border border-slate-200 p-1 font-semibold text-center text-xs h-12 min-w-10 ${
                    isWeekend ? 'bg-slate-200 text-slate-600' : ''
                  }`}
                >
                  <div className="flex flex-col items-center justify-center h-full">
                    <div className="font-bold">{day}</div>
                  </div>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {employees.map((emp, idx) => (
            <tr key={emp.employee_id} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
              <td className="border border-slate-200 p-2 font-medium bg-slate-50 sticky left-0 z-10 w-40 text-xs truncate">
                {emp.name}
              </td>
              {days.map(day => {
                const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
                const iso = toLocalISO(date);

                // Significant events on this day (mission/conge/ferie). Weekends ignored here.
                const dayEvents: LaravelPlanningEvent[] = [
                  ...emp.events.filter(e => e.type !== 'weekend' && eventCoversDate(e, iso)),
                  ...feries.filter(f => eventCoversDate(f, iso)),
                ];

                const isWeekendForEmp = emp.events.some(
                  e => e.type === 'weekend' && eventCoversDate(e, iso),
                );

                // Pick the dominant background: ferie > mission > conge > weekend > none
                let cellBg = '';
                if (dayEvents.some(e => e.type === 'ferie' || e.type === 'holiday')) {
                  cellBg = TYPE_BADGE.ferie.cellBg;
                } else if (dayEvents.some(e => e.type === 'mission')) {
                  cellBg = TYPE_BADGE.mission.cellBg;
                } else if (dayEvents.some(e => e.type === 'conge')) {
                  cellBg = TYPE_BADGE.conge.cellBg;
                } else if (isWeekendForEmp) {
                  cellBg = 'bg-slate-100';
                }

                const tooltip = dayEvents
                  .map(e => `${TYPE_LABELS[e.type] || e.type}${e.label ? ` – ${e.label}` : ''}`)
                  .join('\n');

                return (
                  <td
                    key={`${emp.employee_id}-${day}`}
                    className={`border border-slate-200 p-1 text-center h-12 ${cellBg} hover:opacity-80 transition-opacity`}
                    title={tooltip || undefined}
                    data-testid={`cell-team-${emp.employee_id}-${day}`}
                  >
                    {dayEvents.length > 0 && (
                      <div className="flex flex-wrap items-center justify-center gap-0.5">
                        {dayEvents.map((e, i) => {
                          const meta = TYPE_BADGE[e.type] ?? TYPE_BADGE.conge;
                          return (
                            <span
                              key={i}
                              className={`inline-flex items-center justify-center w-4 h-4 rounded text-[10px] font-bold ${meta.bg} ${meta.text}`}
                            >
                              {meta.token}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function CalendarPage() {
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const { role } = useAuth();

  const { data: users = [], isLoading: usersLoading } = useQuery({
    queryKey: ['/api/users'],
  }) as { data: User[]; isLoading: boolean };

  const { data: requests = [], isLoading: requestsLoading } = useQuery({
    queryKey: ['/api/requests'],
  }) as { data: Request[]; isLoading: boolean };

  const { data: missions = [], isLoading: missionsLoading } = useQuery({
    queryKey: ['/api/missions'],
  }) as { data: Mission[]; isLoading: boolean };

  // === PLANNING ==========================================================
  const monthKey = useMemo(() => toMonthKey(currentMonth), [currentMonth]);
  const { data: planning, isLoading: planningLoading } = usePlanning(monthKey);
  const { data: servicePlanning, isLoading: servicePlanningLoading } = usePlanningService(monthKey);

  /** Group expanded dates by event type so the calendar can highlight them. */
  const datesByType = useMemo(() => {
    const map: Record<string, Date[]> = {};
    (planning?.events ?? []).forEach(ev => {
      const dates = expandEvent(ev);
      if (!map[ev.type]) map[ev.type] = [];
      map[ev.type].push(...dates);
    });
    return map;
  }, [planning]);

  /** Get all events that cover a given date (a single day may belong to many). */
  const eventsForDate = (target: Date | undefined) => {
    if (!target) return [];
    return (planning?.events ?? []).filter(ev =>
      expandEvent(ev).some(d => sameDay(d, target))
    );
  };

  const eventsForSelectedDate = eventsForDate(date);

  const teamMembers = useMemo(() => {
    if (!Array.isArray(users)) return [];
    return users.filter((u: User) => u.id !== 1);
  }, [users]);

  const isManager = role === 'manager' || role === 'hr' || role === 'admin';
  const isLoading = usersLoading || requestsLoading || missionsLoading;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold text-foreground tracking-tight">Calendrier</h1>
        <p className="text-muted-foreground mt-1">
          {role === 'manager' ? "Vue d'ensemble des plannings et absences de l'équipe." : role === 'hr' ? "Vue d'ensemble des plannings et absences." : "Votre planning personnel et jours de congés."}
        </p>
      </div>

      {role === 'manager' ? (
        <Card className="enterprise-shadow border-none rounded-2xl">
          <CardHeader>
            <CardTitle>
              Calendrier Équipe – {currentMonth.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}
            </CardTitle>
            <CardDescription>
              État de chaque employé du service pour chaque jour du mois.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1))}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-sm font-medium"
                  data-testid="button-prev-month"
                >
                  ← Mois Précédent
                </button>
                <button
                  onClick={() => setCurrentMonth(new Date())}
                  className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-sm font-medium"
                  data-testid="button-current-month"
                >
                  Aujourd'hui
                </button>
                <button
                  onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1))}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-sm font-medium"
                  data-testid="button-next-month"
                >
                  Mois Suivant →
                </button>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 ml-auto text-xs text-slate-600">
                  <span className="flex items-center gap-1.5">
                    <span className="inline-flex items-center justify-center w-4 h-4 rounded bg-orange-500 text-white text-[10px] font-bold">M</span>
                    Mission
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="inline-flex items-center justify-center w-4 h-4 rounded bg-blue-500 text-white text-[10px] font-bold">C</span>
                    Congé
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="inline-flex items-center justify-center w-4 h-4 rounded bg-red-500 text-white text-[10px] font-bold">F</span>
                    Férié
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="inline-block w-4 h-4 rounded bg-slate-200 border border-slate-300" />
                    Week-end
                  </span>
                </div>
              </div>

              {servicePlanningLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-40 w-full" />
                </div>
              ) : (
                <TeamCalendarTable
                  employees={servicePlanning?.employees ?? []}
                  feries={servicePlanning?.feries ?? []}
                  currentMonth={currentMonth}
                />
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid lg:grid-cols-5 gap-6">
            <Card className="enterprise-shadow border-none rounded-2xl lg:col-span-3">
              <CardContent className="p-6">
                <CalendarUI
                  mode="single"
                  selected={date}
                  onSelect={setDate}
                  month={currentMonth}
                  onMonthChange={setCurrentMonth}
                  className="w-full"
                  classNames={{
                    months: "w-full",
                    month: "w-full space-y-4",
                    caption: "flex justify-center pt-1 relative items-center text-base font-semibold",
                    table: "w-full border-collapse",
                    head_row: "flex w-full",
                    head_cell: "text-muted-foreground rounded-md w-full font-medium text-[0.8rem] py-2",
                    row: "flex w-full mt-1.5",
                    cell: "relative p-0 text-center text-sm flex-1 aspect-square focus-within:relative focus-within:z-20",
                    day: "h-full w-full p-0 font-medium aria-selected:opacity-100 hover:bg-orange-100 rounded-lg transition-colors",
                    day_today: "bg-[#E87722]/10 text-[#E87722] font-bold ring-2 ring-[#E87722]/30",
                    day_selected: "bg-[#E87722] text-white hover:bg-[#E87722] hover:text-white focus:bg-[#E87722] focus:text-white",
                    day_outside: "text-muted-foreground/40",
                    day_disabled: "text-muted-foreground/30",
                  }}
                  modifiers={{
                    conge:   datesByType['conge']   ?? [],
                    mission: datesByType['mission'] ?? [],
                    holiday: [...(datesByType['holiday'] ?? []), ...(datesByType['ferie'] ?? [])],
                    weekend: datesByType['weekend'] ?? [],
                  }}
                  modifiersClassNames={{
                    conge:   "!bg-blue-100 !text-blue-800 font-semibold hover:!bg-blue-200",
                    mission: "!bg-orange-100 !text-orange-800 font-semibold hover:!bg-orange-200",
                    holiday: "!bg-red-100 !text-red-800 font-semibold hover:!bg-red-200",
                    weekend: "!bg-slate-200 !text-slate-700 font-semibold hover:!bg-slate-300",
                  }}
                />

                {planningLoading && (
                  <p className="mt-3 text-center text-xs text-slate-400" data-testid="text-planning-loading">
                    Chargement du planning…
                  </p>
                )}

                <div className="mt-6 pt-5 border-t border-gray-100 flex flex-wrap items-center gap-x-5 gap-y-2 justify-center">
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-sm bg-blue-100 border border-blue-300" />
                    <span className="text-xs text-gray-600">Congé</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-sm bg-orange-100 border border-orange-300" />
                    <span className="text-xs text-gray-600">Mission</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-sm bg-red-100 border border-red-300" />
                    <span className="text-xs text-gray-600">Jour férié</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-sm bg-slate-200 border border-slate-300" />
                    <span className="text-xs text-gray-600">Week-end</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-sm bg-[#E87722]/20 border border-[#E87722]/40" />
                    <span className="text-xs text-gray-600">Aujourd'hui</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="enterprise-shadow border-none rounded-2xl lg:col-span-2">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">
                  {date?.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }) || "Aujourd'hui"}
                </CardTitle>
                <CardDescription className="text-xs">Événements du jour sélectionné</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {eventsForSelectedDate.length === 0 ? (
                  <div className="text-center py-10 text-sm text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                    Aucun événement programmé.
                  </div>
                ) : (
                  eventsForSelectedDate.map((event, idx) => (
                    <div
                      key={idx}
                      data-testid={`card-planning-event-${idx}`}
                      className={`p-3 rounded-lg border ${getColorClass(event.type)}`}
                    >
                      <p className="font-semibold text-sm">
                        {event.label || TYPE_LABELS[event.type] || event.type}
                      </p>
                      <p className="text-xs opacity-75 mt-0.5">
                        {event.start === event.end
                          ? new Date(event.start).toLocaleDateString("fr-FR")
                          : `${new Date(event.start).toLocaleDateString("fr-FR")} → ${new Date(event.end).toLocaleDateString("fr-FR")}`}
                      </p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
