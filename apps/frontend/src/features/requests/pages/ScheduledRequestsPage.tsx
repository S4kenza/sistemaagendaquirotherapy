import { useEffect, useMemo, useState } from "react";
import { scheduledRequests } from "../../../api/requests.api";
import EmptyState from "../../../components/feedback/EmptyState";
import ErrorAlert from "../../../components/feedback/ErrorAlert";
import LoadingCard from "../../../components/feedback/LoadingCard";
import type { AppointmentRequest } from "../../../types/api.types";
import { dayTitleFromDateKey, dateKeyFromIso, fmtDateOnly, fmtDateTime, fmtTimeOnly } from "../../../utils/dates";
import { pickApiMessage } from "../../../utils/format";

export default function ScheduledRequestsPage() {
  const [items, setItems] = useState<AppointmentRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [selectedDayKey, setSelectedDayKey] = useState("");
  const [calendarMonthOffset, setCalendarMonthOffset] = useState(0);

  async function load() {
    setErr(null);
    setLoading(true);
    try {
      setItems(await scheduledRequests());
    } catch (e: any) {
      setErr(pickApiMessage(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const itemsByDay = useMemo(() => {
    const grouped = new Map<string, { dayKey: string; title: string; items: AppointmentRequest[] }>();

    for (const item of items) {
      const dayKey = item.slot ? dateKeyFromIso(item.slot.startAt) : null;
      if (!dayKey) continue;

      const current = grouped.get(dayKey);
      if (current) {
        current.items.push(item);
      } else {
        grouped.set(dayKey, {
          dayKey,
          title: dayTitleFromDateKey(dayKey),
          items: [item],
        });
      }
    }

    return Array.from(grouped.values())
      .sort((a, b) => a.dayKey.localeCompare(b.dayKey))
      .map((group) => ({
        ...group,
        items: group.items.sort((a, b) => {
          const at = a.slot ? new Date(a.slot.startAt).getTime() : 0;
          const bt = b.slot ? new Date(b.slot.startAt).getTime() : 0;
          return at - bt;
        }),
      }));
  }, [items]);
  const availableDayMap = useMemo(() => new Map(itemsByDay.map((group) => [group.dayKey, group])), [itemsByDay]);
  const selectedDay = itemsByDay.find((group) => group.dayKey === selectedDayKey) ?? itemsByDay[0] ?? null;
  const visibleMonth = useMemo(() => {
    const base = selectedDay ? new Date(`${selectedDay.dayKey}T00:00:00`) : new Date();
    return new Date(base.getFullYear(), base.getMonth() + calendarMonthOffset, 1);
  }, [calendarMonthOffset, selectedDay]);
  const monthLabel = visibleMonth.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
  const calendarDays = useMemo(() => {
    const start = new Date(visibleMonth);
    const startWeekday = (start.getDay() + 6) % 7;
    start.setDate(start.getDate() - startWeekday);

    return Array.from({ length: 42 }, (_, index) => {
      const current = new Date(start);
      current.setDate(start.getDate() + index);
      const dayKey = dateKeyFromIso(current.toISOString());
      const dayItems = dayKey ? availableDayMap.get(dayKey)?.items.length ?? 0 : 0;
      return {
        date: current,
        dayKey: dayKey ?? "",
        dayNumber: current.getDate(),
        isCurrentMonth: current.getMonth() === visibleMonth.getMonth(),
        itemCount: dayItems,
      };
    });
  }, [availableDayMap, visibleMonth]);

  useEffect(() => {
    if (!selectedDayKey && itemsByDay.length > 0) {
      setSelectedDayKey(itemsByDay[0].dayKey);
    }
  }, [itemsByDay, selectedDayKey]);

  useEffect(() => {
    if (!selectedDay) return;
    const selectedDate = new Date(`${selectedDay.dayKey}T00:00:00`);
    const firstVisibleDate = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1);
    if (selectedDate.getFullYear() === firstVisibleDate.getFullYear() && selectedDate.getMonth() === firstVisibleDate.getMonth()) {
      return;
    }

    const diffMonths =
      (selectedDate.getFullYear() - firstVisibleDate.getFullYear()) * 12 + (selectedDate.getMonth() - firstVisibleDate.getMonth());
    if (diffMonths !== 0) {
      setCalendarMonthOffset((current) => current + diffMonths);
    }
  }, [selectedDay, visibleMonth]);

  return (
    <div className="space-y-4">
      <div className="page-card flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="section-title">Agendadas</h1>
          <p className="section-subtitle">Selecciona una fecha para ver sus agendas, usuario y motivo.</p>
        </div>
        <button className="btn-secondary" onClick={load} disabled={loading}>
          Recargar
        </button>
      </div>

      <ErrorAlert message={err} />

      {loading ? (
        <LoadingCard />
      ) : items.length === 0 ? (
        <EmptyState message="No hay solicitudes agendadas." />
      ) : (
        <div className="grid gap-4 xl:grid-cols-[280px_minmax(0,1fr)]">
          <aside className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 shadow-sm">
            <div className="border-b border-slate-200 pb-3">
              <div className="text-sm font-bold uppercase tracking-wide text-slate-500">Calendario</div>
              <div className="mt-1 text-sm text-slate-600">Selecciona una fecha para ver todas las agendas de ese dia.</div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2">
              <button
                type="button"
                className="rounded-full border border-slate-200 bg-white px-3 py-1 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
                onClick={() => setCalendarMonthOffset((current) => current - 1)}
              >
                Anterior
              </button>
              <div className="text-sm font-bold capitalize text-slate-900">{monthLabel}</div>
              <button
                type="button"
                className="rounded-full border border-slate-200 bg-white px-3 py-1 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
                onClick={() => setCalendarMonthOffset((current) => current + 1)}
              >
                Siguiente
              </button>
            </div>

            <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              <div>L</div>
              <div>M</div>
              <div>M</div>
              <div>J</div>
              <div>V</div>
              <div>S</div>
              <div>D</div>
            </div>

            <div className="mt-2 grid grid-cols-7 gap-1">
              {calendarDays.map((day) => {
                const isSelectedDay = day.dayKey === selectedDay?.dayKey;
                const hasItems = day.itemCount > 0;
                return (
                  <button
                    key={`${day.dayKey}-${day.dayNumber}`}
                    type="button"
                    disabled={!hasItems}
                    onClick={() => setSelectedDayKey(day.dayKey)}
                    className={`min-h-14 rounded-2xl border px-1 py-2 text-center transition ${
                      isSelectedDay
                        ? "border-slate-900 bg-slate-900 text-white shadow-lg shadow-slate-900/10"
                        : hasItems
                          ? "border-sky-200 bg-sky-50 text-sky-900 hover:border-sky-300 hover:bg-sky-100"
                          : "border-slate-200 bg-white text-slate-300"
                    } ${day.isCurrentMonth ? "" : "opacity-45"}`}
                  >
                    <div className="text-sm font-bold">{day.dayNumber}</div>
                    <div className="mt-1 text-[10px] font-semibold">{hasItems ? `${day.itemCount} citas` : "-"}</div>
                  </button>
                );
              })}
            </div>
          </aside>

          <section className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 shadow-sm">
            {!selectedDay ? (
              <EmptyState message="No hay agendas para mostrar." compact />
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{selectedDay.title}</div>
                    <div className="text-xl font-extrabold text-slate-900">
                      {fmtDateOnly(selectedDay.items[0].slot?.startAt ?? `${selectedDay.dayKey}T00:00:00`)}
                    </div>
                  </div>
                  <div className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600 shadow-sm">
                    {selectedDay.items.length} agendadas
                  </div>
                </div>

                <div className="mt-4 grid gap-3">
                  {selectedDay.items.map((r) => (
                    <div key={r.id} className="rounded-2xl border border-sky-200 bg-white p-4 shadow-sm">
                      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <div className="text-xl font-extrabold tracking-tight text-slate-900">
                              {r.user?.profile ? `${r.user.profile.firstName} ${r.user.profile.lastName}` : r.user?.email ?? `Usuario #${r.userId}`}
                            </div>
                            <div className="rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-800">Request #{r.id}</div>
                          </div>

                          <div className="text-sm text-slate-600">{r.user?.email ?? `#${r.userId}`}</div>

                          {r.slot ? (
                            <div className="rounded-xl border border-sky-100 bg-sky-50/80 p-3">
                              <div className="text-sm font-bold uppercase tracking-wide text-sky-700">Horario</div>
                              <div className="mt-1 text-lg font-extrabold text-slate-900">
                                {fmtTimeOnly(r.slot.startAt)} {"->"} {fmtTimeOnly(r.slot.endAt)}
                              </div>
                              <div className="mt-1 text-sm font-medium text-slate-700">
                                {fmtDateOnly(r.slot.startAt)}
                              </div>
                              <div className="mt-1 text-sm text-slate-600">Servicio: {r.slot.service?.name ?? "Consulta General"}</div>
                            </div>
                          ) : (
                            <div className="text-sm text-slate-600">Slot: #{r.slotId}</div>
                          )}

                          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-sm text-slate-700">
                            <span className="font-semibold text-slate-900">Motivo:</span> {r.reason}
                          </div>
                          {r.decisionNote && (
                            <div className="text-sm text-slate-700">
                              <span className="font-semibold text-slate-900">Nota:</span> {r.decisionNote}
                            </div>
                          )}
                        </div>

                        <div className="flex w-full flex-col gap-2 md:w-72">
                          <div className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-sm font-semibold text-sky-900">
                            Agendada
                          </div>
                          <div className="text-xs text-slate-500">Aprobada: {r.decidedAt ? fmtDateTime(r.decidedAt) : "-"}</div>
                          <div className="text-xs text-slate-500">Google: {r.eventMirror?.htmlLink ? "Sincronizado" : "Sin enlace"}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
