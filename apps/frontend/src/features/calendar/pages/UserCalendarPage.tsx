import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { listCalendarSlots } from "../../../api/slots.api";
import type { CalendarSlot } from "../../../types/api.types";
import EmptyState from "../../../components/feedback/EmptyState";
import ErrorAlert from "../../../components/feedback/ErrorAlert";
import LoadingCard from "../../../components/feedback/LoadingCard";
import { SLOT_CALENDAR_UI } from "../../../constants/status-ui";
import { dateKeyFromDate, dateKeyFromIso, dayTitleFromDateKey, fmtTimeOnly } from "../../../utils/dates";
import { pickApiMessage } from "../../../utils/format";

const LOOKAHEAD_DAYS = 62;
const DEFAULT_VISIBLE_SLOTS = 4;

export default function UserCalendarPage() {
  const [slots, setSlots] = useState<CalendarSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [calendarDays, setCalendarDays] = useState<7 | 31>(31);
  const [offset, setOffset] = useState(0);
  const [expandedDays, setExpandedDays] = useState<Record<string, boolean>>({});

  async function load() {
    setErr(null);
    setLoading(true);
    try {
      const data = await listCalendarSlots();
      setSlots(data);
      setOffset(0);
      setExpandedDays({});
    } catch (e: any) {
      setErr(pickApiMessage(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const maxStartOffset = Math.max(0, LOOKAHEAD_DAYS - calendarDays);
  const navStep = calendarDays === 31 ? 31 : 7;
  const slotsByDay = useMemo(() => {
    const map = new Map<string, CalendarSlot[]>();
    for (const s of slots) {
      const key = dateKeyFromIso(s.startAt);
      if (!key) continue;
      const list = map.get(key) ?? [];
      list.push(s);
      map.set(key, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());
    }
    return map;
  }, [slots]);

  function getSlotUi(slot: CalendarSlot) {
    if (slot.status === "LOCKED") return SLOT_CALENDAR_UI.TAKEN;
    if (slot.activeRequests > 0) return SLOT_CALENDAR_UI.PENDING;
    return SLOT_CALENDAR_UI.FREE;
  }

  function toggleDay(dayKey: string) {
    setExpandedDays((current) => ({
      ...current,
      [dayKey]: !current[dayKey],
    }));
  }

  return (
    <div className="space-y-4">
      <div className="page-card flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="section-title">Calendario de slots</h1>
          <p className="section-subtitle">Verifica disponibilidad por dia. Los slots libres se pueden solicitar directo desde aqui.</p>
        </div>
        <button className="btn-secondary" onClick={load}>
          Recargar
        </button>
      </div>

      <ErrorAlert message={err} />

      {loading ? (
        <LoadingCard />
      ) : (
        <section className="overflow-hidden rounded-2xl border border-white/60 bg-white/90 shadow-lg shadow-slate-900/5">
          <div className="bg-slate-900 px-4 py-2 text-sm font-bold text-white">Slots (proximos 2 meses)</div>
          <div className="space-y-4 p-4">
            <div className="flex flex-wrap gap-2 text-xs">
              <span className={`rounded-full border px-2 py-1 ${SLOT_CALENDAR_UI.FREE.chipClass}`}>{SLOT_CALENDAR_UI.FREE.label}</span>
              <span className={`rounded-full border px-2 py-1 ${SLOT_CALENDAR_UI.PENDING.chipClass}`}>{SLOT_CALENDAR_UI.PENDING.label}</span>
              <span className={`rounded-full border px-2 py-1 ${SLOT_CALENDAR_UI.TAKEN.chipClass}`}>{SLOT_CALENDAR_UI.TAKEN.label}</span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-2">
                <button className={`btn-secondary ${calendarDays === 7 ? "ring-2 ring-slate-300" : ""}`} onClick={() => setCalendarDays(7)}>
                  7 dias
                </button>
                <button
                  className={`btn-secondary ${calendarDays === 31 ? "ring-2 ring-slate-300" : ""}`}
                  onClick={() => {
                    setCalendarDays(31);
                    setOffset((v) => Math.min(v, Math.max(0, LOOKAHEAD_DAYS - 31)));
                  }}
                >
                  31 dias
                </button>
              </div>
              <div className="flex gap-2">
                <button className="btn-secondary" aria-label="Ver periodo anterior del calendario" onClick={() => setOffset((v) => Math.max(0, v - navStep))} disabled={offset === 0}>
                  Anterior
                </button>
                <button
                  className="btn-secondary"
                  aria-label="Ver siguiente periodo del calendario"
                  onClick={() => setOffset((v) => Math.min(maxStartOffset, v + navStep))}
                  disabled={offset >= maxStartOffset}
                >
                  Siguiente
                </button>
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-7">
              {Array.from({ length: calendarDays }, (_, i) => {
                const day = new Date();
                day.setHours(0, 0, 0, 0);
                day.setDate(day.getDate() + offset + i);
                const key = dateKeyFromDate(day);
                const daySlots = slotsByDay.get(key) ?? [];
                const freeCount = daySlots.filter((slot) => slot.status === "OPEN" && slot.activeRequests === 0).length;
                const pendingCount = daySlots.filter((slot) => slot.status === "OPEN" && slot.activeRequests > 0).length;
                const takenCount = daySlots.filter((slot) => slot.status === "LOCKED").length;
                const isExpanded = expandedDays[key] ?? false;
                const visibleSlots = isExpanded ? daySlots : daySlots.slice(0, DEFAULT_VISIBLE_SLOTS);
                const hiddenCount = Math.max(0, daySlots.length - visibleSlots.length);

                return (
                  <div key={key} className="min-h-52 rounded-xl border border-slate-200 bg-white p-3">
                    <div className="border-b border-slate-100 pb-2">
                      <div className="text-xs font-bold uppercase tracking-wide text-slate-500">{dayTitleFromDateKey(key)}</div>
                      {daySlots.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-2 text-[11px]">
                          <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-1 text-slate-600">{daySlots.length} horarios</span>
                          <span className={`rounded-full border px-2 py-1 ${SLOT_CALENDAR_UI.FREE.chipClass}`}>{freeCount} libres</span>
                          <span className={`rounded-full border px-2 py-1 ${SLOT_CALENDAR_UI.PENDING.chipClass}`}>{pendingCount} pendientes</span>
                          <span className={`rounded-full border px-2 py-1 ${SLOT_CALENDAR_UI.TAKEN.chipClass}`}>{takenCount} tomados</span>
                        </div>
                      )}
                    </div>

                    {daySlots.length === 0 ? (
                      <div className="pt-3 text-xs text-slate-400">No hay slots en este dia</div>
                    ) : (
                      <div className="space-y-2 pt-3">
                        {visibleSlots.map((s) => {
                          const ui = getSlotUi(s);

                          if (s.status === "LOCKED" || s.activeRequests > 0) {
                            return (
                              <div key={s.id} className={`flex items-center justify-between gap-3 rounded-lg border px-2 py-2 text-xs ${ui.cardClass}`}>
                                <div className="font-semibold">
                                  {fmtTimeOnly(s.startAt)} {"->"} {fmtTimeOnly(s.endAt)}
                                </div>
                                <div className="rounded-full border border-current/20 px-2 py-1 font-semibold">{ui.label}</div>
                              </div>
                            );
                          }

                          return (
                            <Link
                              key={s.id}
                              to={`/request?slotId=${encodeURIComponent(s.id)}`}
                              aria-label={`Solicitar cita en slot ${s.id}`}
                              className={`interactive-card flex items-center justify-between gap-3 rounded-lg border px-2 py-2 text-xs ${ui.cardClass}`}
                            >
                              <div className="font-semibold">
                                {fmtTimeOnly(s.startAt)} {"->"} {fmtTimeOnly(s.endAt)}
                              </div>
                              <div className="rounded-full border border-current/20 px-2 py-1 font-semibold">{ui.label}</div>
                            </Link>
                          );
                        })}

                        {hiddenCount > 0 && (
                          <button className="w-full rounded-lg border border-slate-200 px-2 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50" onClick={() => toggleDay(key)}>
                            Ver {hiddenCount} horarios mas
                          </button>
                        )}

                        {isExpanded && daySlots.length > DEFAULT_VISIBLE_SLOTS && (
                          <button className="w-full rounded-lg border border-slate-200 px-2 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50" onClick={() => toggleDay(key)}>
                            Ver menos
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            {slots.length === 0 && <EmptyState message="No hay slots en este rango." />}
          </div>
        </section>
      )}
    </div>
  );
}
