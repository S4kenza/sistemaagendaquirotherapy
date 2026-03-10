import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { googleEvents, googleStatus, openGoogleConnect } from "../../../api/google.api";
import { listCalendarSlots } from "../../../api/slots.api";
import EmptyState from "../../../components/feedback/EmptyState";
import ErrorAlert from "../../../components/feedback/ErrorAlert";
import { SLOT_CALENDAR_UI } from "../../../constants/status-ui";
import type { CalendarSlot, GoogleEvent } from "../../../types/api.types";
import { dateKeyFromDate, dateKeyFromIso, dayTitleFromDateKey, fmtDateOnly, fmtTimeOnly } from "../../../utils/dates";
import { pickApiMessage } from "../../../utils/format";

const LOOKAHEAD_DAYS = 62;
const DEFAULT_SUMMARY_ITEMS = 4;
const DEFAULT_VISIBLE_ITEMS = 4;
function dateKeyFromGoogleStart(start?: GoogleEvent["start"]) {
  if (!start) return null;
  if (start.date) return start.date;
  if (!start.dateTime) return null;
  return dateKeyFromIso(start.dateTime);
}

function displayTime(ev: GoogleEvent) {
  const dt = ev.start?.dateTime;
  if (!dt) return "Todo el dia";
  const d = new Date(dt);
  if (Number.isNaN(d.getTime())) return "Hora invalida";
  return d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
}

function eventClassName(ev: GoogleEvent) {
  if (ev.status === "cancelled") return "border-slate-300 bg-slate-100 text-slate-600";
  if (ev.start?.date) return "border-amber-200 bg-amber-50 text-amber-900";
  return "border-cyan-200 bg-cyan-50 text-cyan-900";
}

function isMirroredApprovedEvent(ev: GoogleEvent) {
  return (ev.summary ?? "").trim().startsWith("Cita:");
}

const SECRETARY_SLOT_UI = {
  FREE: SLOT_CALENDAR_UI.FREE,
  PENDING: SLOT_CALENDAR_UI.PENDING,
  TAKEN: {
    chipClass: "border-sky-200 bg-sky-50 text-sky-900",
    cardClass: "border-sky-200 bg-sky-50 text-sky-900",
    label: "Agendado",
  },
} as const;

export default function SecretaryCalendarPage() {
  const [slots, setSlots] = useState<CalendarSlot[]>([]);
  const [gConnected, setGConnected] = useState<boolean | null>(null);
  const [gEvents, setGEvents] = useState<GoogleEvent[]>([]);
  const [reloading, setReloading] = useState(false);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [calendarDays, setCalendarDays] = useState<7 | 31>(31);
  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedEvent, setSelectedEvent] = useState<{ ev: GoogleEvent; dayKey: string } | null>(null);
  const [selectedSummaryDayKey, setSelectedSummaryDayKey] = useState<string>("");
  const [summaryExpanded, setSummaryExpanded] = useState(false);
  const [expandedDays, setExpandedDays] = useState<Record<string, boolean>>({});

  const [err, setErr] = useState<string | null>(null);

  async function load() {
    setErr(null);
    setReloading(true);
    try {
      const [s, gs] = await Promise.allSettled([listCalendarSlots(), googleStatus()]);
      if (s.status === "fulfilled") setSlots(s.value);
      if (gs.status === "fulfilled") setGConnected(gs.value.connected);
      else setGConnected(null);
      setExpandedDays({});
    } catch (e: any) {
      setErr(pickApiMessage(e));
    } finally {
      setReloading(false);
    }
  }

  async function loadEvents() {
    setErr(null);
    setLoadingEvents(true);
    try {
      const ev = await googleEvents();
      setGEvents(ev);
      setWeekOffset(0);
      setSelectedEvent(null);
    } catch (e: any) {
      setErr(pickApiMessage(e));
      setGEvents([]);
    } finally {
      setLoadingEvents(false);
    }
  }

  async function onConnectGoogle() {
    setErr(null);
    try {
      await openGoogleConnect();
      // Refresca el estado luego de iniciar OAuth para mostrar conexion cuando vuelva.
      setTimeout(() => {
        load();
      }, 1200);
    } catch (e: any) {
      setErr(pickApiMessage(e));
    }
  }

  function openGoogleCalendarPage() {
    window.open("https://calendar.google.com/calendar", "_blank", "noopener,noreferrer");
  }

  function openGoogleCalendarPageSameTab() {
    window.open(
      "https://calendar.google.com/calendar",
      "google-calendar-helper",
      "popup=yes,width=1280,height=820,resizable=yes,scrollbars=yes"
    );
  }

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (gConnected) {
      loadEvents();
      return;
    }
    if (gConnected === false) {
      setGEvents([]);
    }
  }, [gConnected]);

  const maxStartOffset = Math.max(0, LOOKAHEAD_DAYS - calendarDays);
  const navStep = calendarDays === 31 ? 31 : 7;
  const eventsByDay = useMemo(() => {
    const map = new Map<string, GoogleEvent[]>();
    for (const ev of gEvents) {
      if (isMirroredApprovedEvent(ev)) continue;
      const key = dateKeyFromGoogleStart(ev.start);
      if (!key) continue;
      const list = map.get(key) ?? [];
      list.push(ev);
      map.set(key, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => {
        const at = a.start?.dateTime ? new Date(a.start.dateTime).getTime() : 0;
        const bt = b.start?.dateTime ? new Date(b.start.dateTime).getTime() : 0;
        return at - bt;
      });
    }
    return map;
  }, [gEvents]);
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
    if (slot.status === "LOCKED") return SECRETARY_SLOT_UI.TAKEN;
    if (slot.activeRequests > 0) return SECRETARY_SLOT_UI.PENDING;
    return SECRETARY_SLOT_UI.FREE;
  }

  function toggleDay(dayKey: string) {
    setExpandedDays((current) => ({
      ...current,
      [dayKey]: !current[dayKey],
    }));
  }
  const visibleDayKeys = useMemo(() => {
    return Array.from({ length: calendarDays }, (_, i) => {
      const day = new Date();
      day.setHours(0, 0, 0, 0);
      day.setDate(day.getDate() + weekOffset + i);
      return dateKeyFromDate(day);
    });
  }, [calendarDays, weekOffset]);
  const hasItemsInRange = useMemo(() => {
    return visibleDayKeys.some((key) => (eventsByDay.get(key)?.length ?? 0) > 0 || (slotsByDay.get(key)?.length ?? 0) > 0);
  }, [eventsByDay, slotsByDay, visibleDayKeys]);
  const summaryDayKey = selectedSummaryDayKey || visibleDayKeys[0] || "";
  const summarySlots = useMemo(() => {
    return (slotsByDay.get(summaryDayKey) ?? []).filter((slot) => slot.status === "LOCKED" || slot.activeRequests > 0);
  }, [slotsByDay, summaryDayKey]);
  const visibleSummarySlots = summaryExpanded ? summarySlots : summarySlots.slice(0, DEFAULT_SUMMARY_ITEMS);

  useEffect(() => {
    if (!visibleDayKeys.length) return;
    if (!selectedSummaryDayKey || !visibleDayKeys.includes(selectedSummaryDayKey)) {
      setSelectedSummaryDayKey(visibleDayKeys[0]);
      setSummaryExpanded(false);
    }
  }, [selectedSummaryDayKey, visibleDayKeys]);

  return (
    <div className="space-y-4">
      <div className="page-card flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="section-title">Panel Secretary</h1>
          <p className="section-subtitle">Accesos rapidos para gestion de agenda y sincronizacion.</p>
        </div>
        <button className="btn-secondary" onClick={load} disabled={reloading}>
          {reloading ? "Recargando..." : "Recargar"}
        </button>
      </div>

      <ErrorAlert message={err} />

      <div className="grid gap-3 md:grid-cols-3">
        <Link to="/secretary/slots" className="page-card transition hover:-translate-y-0.5">
          <div className="text-lg font-bold text-slate-900">Gestionar slots</div>
          <div className="mt-1 text-sm text-slate-600">Crear y cancelar disponibilidad</div>
        </Link>
        <Link to="/secretary/inbox" className="page-card transition hover:-translate-y-0.5">
          <div className="text-lg font-bold text-slate-900">Inbox</div>
          <div className="mt-1 text-sm text-slate-600">Aprobar o rechazar solicitudes</div>
        </Link>
        <Link to="/secretary/scheduled" className="page-card transition hover:-translate-y-0.5">
          <div className="text-lg font-bold text-slate-900">Agendadas</div>
          <div className="mt-1 text-sm text-slate-600">Ver usuario, motivo y horario aprobados</div>
        </Link>
        <div className="page-card">
          <div className="text-lg font-bold text-slate-900">Google Calendar</div>
          <div className="mt-1 text-sm text-slate-600">
            Estado: {gConnected === null ? "-" : gConnected ? "Conectado" : "No conectado"}
          </div>
          <div className="mt-3 flex gap-2">
            <button className="btn-secondary" onClick={onConnectGoogle}>
              Conectar
            </button>
            <button className="btn-primary" onClick={loadEvents} disabled={!gConnected || loadingEvents}>
              {loadingEvents ? "Cargando..." : "Ver eventos"}
            </button>
            <button className="btn-secondary" type="button" onClick={openGoogleCalendarPageSameTab}>
              Abrir Google Calendar
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-12">
        <section className="overflow-hidden rounded-2xl border border-white/60 bg-white/90 shadow-lg shadow-slate-900/5 xl:col-span-3">
          <div className="bg-slate-900 px-4 py-2 text-sm font-bold text-white">Resumen del dia</div>
          <div className="divide-y divide-slate-100">
            <div className="px-4 py-3 text-sm text-slate-600">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Dia seleccionado</div>
              <div className="mt-1 font-semibold text-slate-900">{summaryDayKey ? dayTitleFromDateKey(summaryDayKey) : "Sin dia"}</div>
              <div className="mt-1 text-xs text-slate-500">Solo se muestran pendientes y agendados.</div>
            </div>
            {visibleSummarySlots.map((s) => (
              <div key={s.id} className={`px-4 py-3 ${getSlotUi(s).cardClass}`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-semibold text-slate-900">{fmtTimeOnly(s.startAt)} {"->"} {fmtTimeOnly(s.endAt)}</div>
                    <div className="mt-1 text-sm text-slate-700">{s.service?.name ?? "Consulta General"}</div>
                  </div>
                  <div className={`inline-flex rounded-full border px-3 py-1.5 text-xs font-bold shadow-sm ${getSlotUi(s).chipClass}`}>{getSlotUi(s).label}</div>
                </div>
                {s.activeRequests > 0 && <div className="mt-2 text-sm text-slate-700">Requests activas: {s.activeRequests}</div>}
              </div>
            ))}
            {summarySlots.length === 0 && <div className="px-4 py-3 text-sm text-slate-600">No hay pendientes ni agendados en este dia.</div>}
            {summarySlots.length > DEFAULT_SUMMARY_ITEMS && (
              <div className="px-4 py-3">
                <button
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                  type="button"
                  onClick={() => setSummaryExpanded((current) => !current)}
                >
                  {summaryExpanded ? "Ver menos" : `Mostrar mas (${summarySlots.length - DEFAULT_SUMMARY_ITEMS})`}
                </button>
              </div>
            )}
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-white/60 bg-white/90 shadow-lg shadow-slate-900/5 xl:col-span-9">
          <div className="bg-slate-900 px-4 py-2 text-sm font-bold text-white">Calendario Google (proximos 2 meses)</div>
          <div className="space-y-4 p-4">
            <div className="flex flex-wrap gap-2 text-xs">
              <span className={`rounded-full border px-3 py-1.5 font-semibold shadow-sm ${SECRETARY_SLOT_UI.FREE.chipClass}`}>{SECRETARY_SLOT_UI.FREE.label}</span>
              <span className={`rounded-full border px-3 py-1.5 font-semibold shadow-sm ${SECRETARY_SLOT_UI.PENDING.chipClass}`}>{SECRETARY_SLOT_UI.PENDING.label}</span>
              <span className={`rounded-full border px-3 py-1.5 font-semibold shadow-sm ${SECRETARY_SLOT_UI.TAKEN.chipClass}`}>{SECRETARY_SLOT_UI.TAKEN.label}</span>
            </div>

            {!gConnected && <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">Conecta Google para ver eventos.</div>}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-2">
                <button className={`btn-secondary ${calendarDays === 7 ? "ring-2 ring-slate-300" : ""}`} onClick={() => setCalendarDays(7)}>
                  7 dias
                </button>
                <button
                  className={`btn-secondary ${calendarDays === 31 ? "ring-2 ring-slate-300" : ""}`}
                  onClick={() => {
                    setCalendarDays(31);
                    setWeekOffset((v) => Math.min(v, Math.max(0, LOOKAHEAD_DAYS - 31)));
                  }}
                >
                  31 dias
                </button>
              </div>
              <div className="flex gap-2">
                <button className="btn-secondary" aria-label="Ver periodo anterior del calendario de secretary" onClick={() => setWeekOffset((v) => Math.max(0, v - navStep))} disabled={weekOffset === 0}>
                  Anterior
                </button>
                <button
                  className="btn-secondary"
                  aria-label="Ver siguiente periodo del calendario de secretary"
                  onClick={() => setWeekOffset((v) => Math.min(maxStartOffset, v + navStep))}
                  disabled={weekOffset >= maxStartOffset}
                >
                  Siguiente
                </button>
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-7">
              {visibleDayKeys.map((key) => {
                const events = eventsByDay.get(key) ?? [];
                const daySlots = slotsByDay.get(key) ?? [];
                const hasItems = events.length > 0 || daySlots.length > 0;
                const dayItems = [
                  ...events.map((ev, index) => ({
                    type: "event" as const,
                    id: ev.id ?? `${key}-${ev.summary ?? "evento"}-${index}`,
                    sortTime: ev.start?.dateTime ? new Date(ev.start.dateTime).getTime() : -1,
                    value: ev,
                  })),
                  ...daySlots.map((slot) => ({
                    type: "slot" as const,
                    id: `slot-${slot.id}`,
                    sortTime: new Date(slot.startAt).getTime(),
                    value: slot,
                  })),
                ].sort((a, b) => a.sortTime - b.sortTime);
                const isExpanded = expandedDays[key] ?? false;
                const visibleItems = isExpanded ? dayItems : dayItems.slice(0, DEFAULT_VISIBLE_ITEMS);
                const hiddenCount = Math.max(0, dayItems.length - visibleItems.length);

                return (
                  <div
                    key={key}
                    className={`min-h-52 rounded-xl border bg-white p-3 ${summaryDayKey === key ? "border-slate-900 ring-2 ring-slate-200" : "border-slate-200"}`}
                  >
                    <div className="border-b border-slate-100 pb-2">
                      <div className="text-xs font-bold uppercase tracking-wide text-slate-500">{dayTitleFromDateKey(key)}</div>
                      {daySlots.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-2 text-[11px]">
                          <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-1 text-slate-600">{daySlots.length} horarios</span>
                          <span className={`rounded-full border px-2 py-1 ${SECRETARY_SLOT_UI.FREE.chipClass}`}>{daySlots.filter((slot) => slot.status === "OPEN" && slot.activeRequests === 0).length} libres</span>
                          <span className={`rounded-full border px-2 py-1 ${SECRETARY_SLOT_UI.PENDING.chipClass}`}>{daySlots.filter((slot) => slot.status === "OPEN" && slot.activeRequests > 0).length} pendientes</span>
                          <span className={`rounded-full border px-2 py-1 ${SECRETARY_SLOT_UI.TAKEN.chipClass}`}>{daySlots.filter((slot) => slot.status === "LOCKED").length} agendados</span>
                        </div>
                      )}
                    </div>

                    {!hasItems ? (
                      <button
                        type="button"
                        className="pt-3 text-left text-xs text-slate-400"
                        onClick={() => {
                          setSelectedSummaryDayKey(key);
                          setSummaryExpanded(false);
                        }}
                      >
                        No hay eventos en este dia
                      </button>
                    ) : (
                      <div
                        className="space-y-2 pt-3"
                        onClick={() => {
                          setSelectedSummaryDayKey(key);
                          setSummaryExpanded(false);
                        }}
                      >
                        {visibleItems.map((item) => {
                          if (item.type === "event") {
                            const ev = item.value;
                            return (
                              <button
                                type="button"
                                key={item.id}
                                className={`interactive-card w-full rounded-lg border px-2 py-2 text-left text-xs ${eventClassName(ev)}`}
                                aria-label={`Ver detalle del evento ${ev.summary ?? "sin titulo"}`}
                                onClick={() => setSelectedEvent({ ev, dayKey: key })}
                              >
                                <div className="font-semibold">{ev.summary ?? "(Sin titulo)"}</div>
                                <div className="mt-1 opacity-80">{displayTime(ev)}</div>
                              </button>
                            );
                          }

                          const s = item.value;
                          const ui = getSlotUi(s);
                          return (
                            <div key={item.id} className={`w-full rounded-lg border px-2 py-2 text-left text-xs ${ui.cardClass}`}>
                              <div className="flex items-start justify-between gap-3">
                                <div className="font-semibold">Slot #{s.id}</div>
                                <div className="rounded-full border border-current/20 px-2 py-1 font-semibold">{ui.label}</div>
                              </div>
                              <div className="mt-1 opacity-90">
                                {fmtTimeOnly(s.startAt)} {"->"} {fmtTimeOnly(s.endAt)} | cupo {s.capacity}
                              </div>
                              {s.activeRequests > 0 && <div className="mt-1 opacity-80">Requests activas: {s.activeRequests}</div>}
                            </div>
                          );
                        })}
                        {hiddenCount > 0 && (
                          <button className="w-full rounded-lg border border-slate-200 px-2 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50" onClick={() => toggleDay(key)}>
                            Mostrar mas ({hiddenCount})
                          </button>
                        )}
                        {isExpanded && dayItems.length > DEFAULT_VISIBLE_ITEMS && (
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
            {!hasItemsInRange && <EmptyState message="No hay eventos ni slots en este rango." />}
          </div>
        </section>
      </div>

      {selectedEvent && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-4" onClick={() => setSelectedEvent(null)}>
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Detalle de evento</div>
                <div className="mt-1 text-lg font-bold text-slate-900">{selectedEvent.ev.summary ?? "(Sin titulo)"}</div>
              </div>
              <div className="flex gap-2">
                <button className="btn-secondary" onClick={() => setSelectedEvent(null)}>
                  Cerrar
                </button>
              </div>
            </div>

            <div className="mt-4 space-y-2 text-sm text-slate-700">
              <div>
                <span className="font-semibold text-slate-900">Fecha:</span> {dayTitleFromDateKey(selectedEvent.dayKey)}
              </div>
              <div>
                <span className="font-semibold text-slate-900">Hora:</span> {displayTime(selectedEvent.ev)}
              </div>
              <div>
                <span className="font-semibold text-slate-900">Estado:</span> {selectedEvent.ev.status ?? "confirmado"}
              </div>
              <div>
                <span className="font-semibold text-slate-900">Tipo:</span> {selectedEvent.ev.start?.date ? "Todo el dia" : "Con hora"}
              </div>
              {selectedEvent.ev.id && (
                <div className="break-all">
                  <span className="font-semibold text-slate-900">ID:</span> {selectedEvent.ev.id}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
