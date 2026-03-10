import { useEffect, useMemo, useState } from "react";
import { createDayOff, deleteDayOff, getScheduleConfig, listCalendarSlots, updateScheduleConfig } from "../../../api/slots.api";
import EmptyState from "../../../components/feedback/EmptyState";
import ErrorAlert from "../../../components/feedback/ErrorAlert";
import LoadingCard from "../../../components/feedback/LoadingCard";
import type { CalendarSlot, DayOff, ScheduleRule } from "../../../types/api.types";
import { dateKeyFromIso, dayTitleFromDateKey, fmtDateOnly, fmtTimeOnly } from "../../../utils/dates";
import { pickApiMessage } from "../../../utils/format";

const DAY_LABELS = ["Domingo", "Lunes", "Martes", "Miercoles", "Jueves", "Viernes", "Sabado"];

type EditableRule = {
  weekday: number;
  isActive: boolean;
  startMinute: number;
  endMinute: number;
  slotDurationMin: number;
};

function minuteToInputValue(minute: number) {
  const hours = String(Math.floor(minute / 60)).padStart(2, "0");
  const mins = String(minute % 60).padStart(2, "0");
  return `${hours}:${mins}`;
}

function inputValueToMinute(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}

function toEditableRule(rule: ScheduleRule): EditableRule {
  return {
    weekday: rule.weekday,
    isActive: rule.isActive,
    startMinute: rule.startMinute,
    endMinute: rule.endMinute,
    slotDurationMin: rule.slotDurationMin,
  };
}

function fmtCalendarDate(value: string) {
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T12:00:00` : value;
  return fmtDateOnly(iso);
}

export default function SlotManagementPage() {
  const [rules, setRules] = useState<EditableRule[]>([]);
  const [dayOffs, setDayOffs] = useState<DayOff[]>([]);
  const [calendarSlots, setCalendarSlots] = useState<CalendarSlot[]>([]);
  const [expandedDays, setExpandedDays] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [savingDayOff, setSavingDayOff] = useState(false);
  const [removingDayOffId, setRemovingDayOffId] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  const [dayOffForm, setDayOffForm] = useState({
    date: "",
    reason: "",
  });

  async function load() {
    setErr(null);
    setOk(null);
    setLoading(true);

    try {
      const [config, slots] = await Promise.all([getScheduleConfig(), listCalendarSlots()]);
      setRules(config.rules.map(toEditableRule));
      setDayOffs(config.dayOffs);
      setCalendarSlots(slots);
    } catch (e: any) {
      setErr(pickApiMessage(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const upcomingDays = useMemo(() => {
    const grouped = new Map<
      string,
      {
        dayKey: string;
        dateLabel: string;
        items: CalendarSlot[];
        freeCount: number;
        pendingCount: number;
        takenCount: number;
      }
    >();

    for (const slot of calendarSlots) {
      const dayKey = dateKeyFromIso(slot.startAt);
      if (!dayKey) continue;

      const current = grouped.get(dayKey);
      const isPending = slot.status === "OPEN" && slot.activeRequests > 0;
      const isTaken = slot.status === "LOCKED" || slot.isTaken;
      const isFree = !isPending && !isTaken;

      if (current) {
        current.items.push(slot);
        current.freeCount += isFree ? 1 : 0;
        current.pendingCount += isPending ? 1 : 0;
        current.takenCount += isTaken ? 1 : 0;
      } else {
        grouped.set(dayKey, {
          dayKey,
          dateLabel: fmtDateOnly(slot.startAt),
          items: [slot],
          freeCount: isFree ? 1 : 0,
          pendingCount: isPending ? 1 : 0,
          takenCount: isTaken ? 1 : 0,
        });
      }
    }

    return Array.from(grouped.values()).sort((a, b) => a.dayKey.localeCompare(b.dayKey));
  }, [calendarSlots]);

  function toggleExpandedDay(dayKey: string) {
    setExpandedDays((current) => (current.includes(dayKey) ? current.filter((item) => item !== dayKey) : [...current, dayKey]));
  }

  function getSlotState(slot: CalendarSlot) {
    if (slot.status === "LOCKED") {
      return {
        label: "Tomado",
        badgeClass: "bg-rose-50 text-rose-700",
        cardClass: "border-rose-200 bg-rose-50/70",
      };
    }

    if (slot.activeRequests > 0) {
      return {
        label: "Pendiente",
        badgeClass: "bg-amber-50 text-amber-700",
        cardClass: "border-amber-200 bg-amber-50/70",
      };
    }

    return {
      label: "Libre",
      badgeClass: "bg-emerald-50 text-emerald-700",
      cardClass: "border-emerald-200 bg-emerald-50/70",
    };
  }

  function updateRule(weekday: number, patch: Partial<EditableRule>) {
    setRules((current) => current.map((rule) => (rule.weekday === weekday ? { ...rule, ...patch } : rule)));
  }

  async function onSaveSchedule(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setOk(null);
    setSavingSchedule(true);

    try {
      const config = await updateScheduleConfig(rules);
      setRules(config.rules.map(toEditableRule));
      setDayOffs(config.dayOffs);
      setOk("Horario automatico actualizado.");
      const slots = await listCalendarSlots();
      setCalendarSlots(slots);
    } catch (e: any) {
      setErr(pickApiMessage(e));
    } finally {
      setSavingSchedule(false);
    }
  }

  async function onCreateDayOff(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setOk(null);
    setSavingDayOff(true);

    try {
      await createDayOff({
        date: dayOffForm.date,
        reason: dayOffForm.reason.trim() || undefined,
      });
      setOk("Dia libre agregado.");
      setDayOffForm({ date: "", reason: "" });
      await load();
    } catch (e: any) {
      setErr(pickApiMessage(e));
    } finally {
      setSavingDayOff(false);
    }
  }

  async function onDeleteDayOff(dayOffId: string) {
    setErr(null);
    setOk(null);
    setRemovingDayOffId(dayOffId);

    try {
      await deleteDayOff(dayOffId);
      setOk("Dia libre eliminado.");
      await load();
    } catch (e: any) {
      setErr(pickApiMessage(e));
    } finally {
      setRemovingDayOffId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="page-card">
        <h1 className="section-title">Horario automatico</h1>
        <p className="section-subtitle">Los slots se generan automaticamente segun el horario semanal. Puedes cambiar horas por dia y bloquear fechas especificas.</p>
      </div>

      <ErrorAlert message={err} />
      {ok && <div className="app-alert-ok">{ok}</div>}

      {loading ? (
        <LoadingCard />
      ) : (
        <>
          <form className="page-card space-y-4" onSubmit={onSaveSchedule}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Horario semanal</h2>
                <p className="text-sm text-slate-600">Duracion recomendada de citas: 30 minutos. Sabado puede quedar como excepcion de 08:00 a 20:00.</p>
              </div>
              <button className="btn-primary" disabled={savingSchedule}>
                {savingSchedule ? "Guardando..." : "Guardar horario"}
              </button>
            </div>

            <div className="space-y-3">
              {rules.map((rule) => (
                <div key={rule.weekday} className="rounded-xl border border-slate-200 bg-slate-50/80 p-3">
                  <div className="grid gap-3 md:grid-cols-5">
                    <label className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <input type="checkbox" checked={rule.isActive} onChange={(e) => updateRule(rule.weekday, { isActive: e.target.checked })} />
                      {DAY_LABELS[rule.weekday]}
                    </label>

                    <div>
                      <label className="field-label">Inicio</label>
                      <input
                        className="field-input"
                        type="time"
                        value={minuteToInputValue(rule.startMinute)}
                        onChange={(e) => updateRule(rule.weekday, { startMinute: inputValueToMinute(e.target.value) })}
                        disabled={!rule.isActive}
                      />
                    </div>

                    <div>
                      <label className="field-label">Fin</label>
                      <input
                        className="field-input"
                        type="time"
                        value={minuteToInputValue(rule.endMinute)}
                        onChange={(e) => updateRule(rule.weekday, { endMinute: inputValueToMinute(e.target.value) })}
                        disabled={!rule.isActive}
                      />
                    </div>

                    <div>
                      <label className="field-label">Duracion</label>
                      <input
                        className="field-input"
                        type="number"
                        min={5}
                        step={5}
                        value={rule.slotDurationMin}
                        onChange={(e) => updateRule(rule.weekday, { slotDurationMin: Number(e.target.value) || 30 })}
                        disabled={!rule.isActive}
                      />
                    </div>

                    <div className="self-end text-sm text-slate-600">
                      {rule.isActive ? `${minuteToInputValue(rule.startMinute)} -> ${minuteToInputValue(rule.endMinute)}` : "Sin atencion"}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </form>

          <div className="grid gap-4 xl:grid-cols-2">
            <form className="page-card space-y-4" onSubmit={onCreateDayOff}>
              <div>
                <h2 className="text-lg font-bold text-slate-900">Dias libres</h2>
                <p className="text-sm text-slate-600">Agrega fechas exactas en las que no se atiende. Los slots futuros de ese dia se eliminan automaticamente.</p>
              </div>

              <div>
                <label className="field-label">Fecha</label>
                <input className="field-input" type="date" value={dayOffForm.date} onChange={(e) => setDayOffForm((s) => ({ ...s, date: e.target.value }))} required />
              </div>

              <div>
                <label className="field-label">Motivo</label>
                <input className="field-input" value={dayOffForm.reason} onChange={(e) => setDayOffForm((s) => ({ ...s, reason: e.target.value }))} placeholder="Ej: feriado, mantenimiento, capacitacion" />
              </div>

              <button className="btn-primary" disabled={savingDayOff}>
                {savingDayOff ? "Guardando..." : "Agregar dia libre"}
              </button>
            </form>

            <div className="page-card space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-slate-900">Fechas bloqueadas</h2>
                <button className="btn-secondary" onClick={load}>
                  Recargar
                </button>
              </div>

              {dayOffs.length === 0 ? (
                <EmptyState message="No hay dias libres configurados." />
              ) : (
                <div className="space-y-2">
                  {dayOffs.map((item) => (
                    <div key={item.id} className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3 md:flex-row md:items-center md:justify-between">
                      <div>
                        <div className="font-semibold text-slate-900">{fmtCalendarDate(item.date)}</div>
                        <div className="text-sm text-slate-600">{item.reason || "Sin motivo"}</div>
                      </div>
                      <button className="btn-danger" disabled={removingDayOffId === item.id} onClick={() => onDeleteDayOff(item.id)}>
                        {removingDayOffId === item.id ? "Eliminando..." : "Eliminar"}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="page-card flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Slots generados</h2>
              <p className="text-sm text-slate-600">Se muestran todos los slots del rango actual, agrupados por dia. Cada tarjeta se puede expandir para ver el detalle completo.</p>
            </div>
            <button className="btn-secondary" onClick={load}>
              Recargar
            </button>
          </div>

          {calendarSlots.length === 0 ? (
            <EmptyState message="No hay slots en este rango." />
          ) : (
            <div className="grid gap-3 xl:grid-cols-2">
              {upcomingDays.map((day) => (
                <div key={day.dayKey} className="page-card space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{dayTitleFromDateKey(day.dayKey)}</div>
                      <div className="font-semibold text-slate-900">{day.dateLabel}</div>
                    </div>
                    <div className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">{day.items.length} slots</div>
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs font-semibold">
                    <span className="rounded-full bg-emerald-50 px-2 py-1 text-emerald-700">Libres: {day.freeCount}</span>
                    <span className="rounded-full bg-amber-50 px-2 py-1 text-amber-700">Pendientes: {day.pendingCount}</span>
                    <span className="rounded-full bg-rose-50 px-2 py-1 text-rose-700">Tomados: {day.takenCount}</span>
                  </div>

                  <div className="space-y-2">
                    {(expandedDays.includes(day.dayKey) ? day.items : day.items.slice(0, 4)).map((slot) => {
                      const state = getSlotState(slot);

                      return (
                        <div key={slot.id} className={`rounded-xl border px-3 py-2 ${state.cardClass}`}>
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="text-sm font-medium text-slate-800">
                                {fmtTimeOnly(slot.startAt)} {"->"} {fmtTimeOnly(slot.endAt)}
                              </div>
                              <div className="text-xs text-slate-600">
                                {slot.isAutoGenerated ? "Automatico" : "Manual"} | {slot.service?.name ?? (slot.serviceId ? `Servicio #${slot.serviceId}` : "Servicio general")}
                              </div>
                            </div>
                            <div className={`rounded-full px-2 py-1 text-xs font-semibold ${state.badgeClass}`}>{state.label}</div>
                          </div>
                        </div>
                      );
                    })}
                    {day.items.length > 4 && (
                      <button className="btn-secondary" type="button" onClick={() => toggleExpandedDay(day.dayKey)}>
                        {expandedDays.includes(day.dayKey) ? "Ver menos" : `Ver mas (${day.items.length - 4})`}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
