import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { createRequest, myRequests } from "../../../api/requests.api";
import { listPublicOpenSlots } from "../../../api/slots.api";
import EmptyState from "../../../components/feedback/EmptyState";
import ErrorAlert from "../../../components/feedback/ErrorAlert";
import type { AllowedSlot, AppointmentRequest } from "../../../types/api.types";
import { dateKeyFromIso, dayTitleFromDateKey, fmtDateOnly, fmtTimeOnly } from "../../../utils/dates";
import { pickApiMessage } from "../../../utils/format";

export default function RequestCreatePage() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const initialSlotId = params.get("slotId") ?? "";

  const [slots, setSlots] = useState<AllowedSlot[]>([]);
  const [slotId, setSlotId] = useState(initialSlotId);
  const [reason, setReason] = useState("");

  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [selectedDayKey, setSelectedDayKey] = useState<string>("");
  const [calendarMonthOffset, setCalendarMonthOffset] = useState(0);
  const [initializedFromQuery, setInitializedFromQuery] = useState(false);
  const [pendingRequest, setPendingRequest] = useState<AppointmentRequest | null>(null);
  const [activeApprovedRequest, setActiveApprovedRequest] = useState<AppointmentRequest | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [slotData, myItems] = await Promise.all([listPublicOpenSlots(), myRequests()]);
        setSlots(slotData);
        setPendingRequest(myItems.find((item) => item.status === "PENDING") ?? null);
        setActiveApprovedRequest(
          myItems
            .filter((item) => item.status === "APPROVED" && item.slot)
            .filter((item) => new Date(item.slot!.endAt).getTime() >= Date.now())
            .sort((a, b) => new Date(a.slot!.startAt).getTime() - new Date(b.slot!.startAt).getTime())[0] ?? null,
        );
      } catch {
        // Keep the form available even if slot list fails.
      }
    })();
  }, []);

  const selected = slots.find((s) => s.id === slotId);
  const hasBlockingRequest = !!pendingRequest || !!activeApprovedRequest;
  const slotsByDay = useMemo(() => {
    const grouped = new Map<
      string,
      {
        dayKey: string;
        title: string;
        items: AllowedSlot[];
      }
    >();

    for (const slot of slots) {
      const dayKey = dateKeyFromIso(slot.startAt);
      if (!dayKey) continue;

      const current = grouped.get(dayKey);
      if (current) {
        current.items.push(slot);
        continue;
      }

      grouped.set(dayKey, {
        dayKey,
        title: dayTitleFromDateKey(dayKey),
        items: [slot],
      });
    }

    return Array.from(grouped.values())
      .sort((a, b) => a.dayKey.localeCompare(b.dayKey))
      .map((group) => ({
        ...group,
        items: group.items.sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime()),
      }));
  }, [slots]);
  const selectedDay = slotsByDay.find((group) => group.dayKey === selectedDayKey) ?? slotsByDay[0] ?? null;
  const availableDayMap = useMemo(() => new Map(slotsByDay.map((group) => [group.dayKey, group])), [slotsByDay]);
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
      const isCurrentMonth = current.getMonth() === visibleMonth.getMonth();
      const availableGroup = dayKey ? availableDayMap.get(dayKey) : undefined;
      return {
        date: current,
        dayKey: dayKey ?? "",
        dayNumber: current.getDate(),
        isCurrentMonth,
        availableCount: availableGroup?.items.length ?? 0,
      };
    });
  }, [availableDayMap, visibleMonth]);

  useEffect(() => {
    if (!initializedFromQuery && initialSlotId && selected) {
      const dayKey = dateKeyFromIso(selected.startAt);
      if (dayKey) {
        setSelectedDayKey(dayKey);
        setInitializedFromQuery(true);
        return;
      }
    }

    if (!selectedDayKey && slotsByDay.length > 0) {
      setSelectedDayKey(slotsByDay[0].dayKey);
    }
  }, [initialSlotId, initializedFromQuery, selected, selectedDayKey, slotsByDay]);

  useEffect(() => {
    if (!selectedDay) return;
    const selectedDate = new Date(`${selectedDay.dayKey}T00:00:00`);
    const firstVisibleDate = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), 1);
    if (selectedDate.getFullYear() === firstVisibleDate.getFullYear() && selectedDate.getMonth() === firstVisibleDate.getMonth()) {
      return;
    }
    const diffMonths = (selectedDate.getFullYear() - firstVisibleDate.getFullYear()) * 12 + (selectedDate.getMonth() - firstVisibleDate.getMonth());
    if (diffMonths !== 0) {
      setCalendarMonthOffset((current) => current + diffMonths);
    }
  }, [selectedDay, visibleMonth]);

  useEffect(() => {
    if (!selectedDay) return;
    if (selected && dateKeyFromIso(selected.startAt) === selectedDay.dayKey) return;
    setSlotId(selectedDay.items[0]?.id ?? "");
  }, [selected, selectedDay]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setOk(null);
    setLoading(true);

    try {
      await createRequest({ slotId, reason, extraData: {} });
      setOk("Solicitud creada (PENDING). El secretario debe aprobarla.");
      setReason("");
      nav("/app");
    } catch (e: any) {
      setErr(pickApiMessage(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="page-card">
        <h1 className="section-title">Solicitar cita</h1>
        <p className="section-subtitle">Solo puedes solicitar sobre slots OPEN. El backend puede responder 409 si el slot ya fue tomado.</p>
      </div>

      <ErrorAlert message={err} />
      {ok && <div className="app-alert-ok">{ok}</div>}
      {pendingRequest && (
        <div className="page-card border border-amber-200 bg-amber-50 text-amber-900">
          <div className="text-sm font-bold uppercase tracking-wide">Ya tienes una solicitud pendiente</div>
          <div className="mt-2 text-sm">
            {pendingRequest.slot
              ? `${fmtDateOnly(pendingRequest.slot.startAt)} | ${fmtTimeOnly(pendingRequest.slot.startAt)} -> ${fmtTimeOnly(pendingRequest.slot.endAt)}`
              : `Solicitud #${pendingRequest.id}`}
          </div>
          <div className="mt-1 text-sm">Debes esperar a que el secretary la apruebe o rechace antes de crear otra.</div>
        </div>
      )}
      {!pendingRequest && activeApprovedRequest?.slot && (
        <div className="page-card border border-sky-200 bg-sky-50 text-sky-950">
          <div className="text-sm font-bold uppercase tracking-wide">Ya tienes una cita agendada</div>
          <div className="mt-2 rounded-2xl border border-sky-200 bg-white/80 p-3">
            <div className="text-sm font-bold text-slate-900">{fmtDateOnly(activeApprovedRequest.slot.startAt)}</div>
            <div className="mt-1 text-base font-extrabold text-sky-900">
              {fmtTimeOnly(activeApprovedRequest.slot.startAt)} {"->"} {fmtTimeOnly(activeApprovedRequest.slot.endAt)}
            </div>
          </div>
          <div className="mt-2 text-sm">No puedes crear otra solicitud mientras esa cita siga vigente. Cuando pase el horario, este bloqueo desaparece solo.</div>
        </div>
      )}

      <form className="page-card space-y-4" onSubmit={onSubmit}>
        <div>
          <label className="field-label">Slot (requerido)</label>
          <div className="mt-3 grid gap-4 xl:grid-cols-[260px_minmax(0,1.6fr)_360px]">
            <aside className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
              <div className="border-b border-slate-200 pb-3">
                <div className="text-sm font-bold uppercase tracking-wide text-slate-500">Fechas</div>
                <div className="mt-1 text-sm text-slate-600">Selecciona un dia en el calendario.</div>
              </div>

              <div className="mt-3">
                {slotsByDay.length === 0 ? (
                  <EmptyState message="No hay slots disponibles en este momento." compact />
                ) : (
                  <>
                    <div className="mb-3 flex items-center justify-between gap-2">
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

                    <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase tracking-wide text-slate-400">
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
                        const isAvailable = day.availableCount > 0;
                        return (
                        <button
                          key={`${day.dayKey}-${day.dayNumber}`}
                          type="button"
                          disabled={!isAvailable || hasBlockingRequest}
                          onClick={() => {
                            setSelectedDayKey(day.dayKey);
                            setInitializedFromQuery(true);
                            }}
                            className={`min-h-14 rounded-2xl border px-1 py-2 text-center transition ${
                              isSelectedDay
                                ? "border-slate-900 bg-slate-900 text-white shadow-lg shadow-slate-900/10"
                                : isAvailable
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-900 hover:border-emerald-300 hover:bg-emerald-100"
                                  : "border-slate-200 bg-white text-slate-300"
                            } ${day.isCurrentMonth ? "" : "opacity-45"}`}
                          >
                            <div className="text-sm font-bold">{day.dayNumber}</div>
                            <div className="mt-1 text-[10px] font-semibold">{isAvailable ? `${day.availableCount} disp.` : "-"}</div>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            </aside>

            <section className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              {!selectedDay ? (
                <EmptyState message="No hay horarios disponibles para mostrar." compact />
              ) : (
                <>
                  <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-3">
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{selectedDay.title}</div>
                      <div className="font-semibold text-slate-900">{fmtDateOnly(selectedDay.items[0].startAt)}</div>
                    </div>
                    <div className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600 shadow-sm">{selectedDay.items.length} horarios</div>
                  </div>

                  <div className="mt-4 grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
                    {selectedDay.items.map((slot) => {
                      const isSelected = slot.id === slotId;
                      return (
                        <button
                          key={slot.id}
                          type="button"
                          onClick={() => setSlotId(slot.id)}
                          disabled={hasBlockingRequest}
                          className={`rounded-2xl border p-4 text-left transition ${
                            isSelected
                              ? "border-emerald-300 bg-emerald-50 shadow-md shadow-emerald-100"
                              : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                          } ${hasBlockingRequest ? "cursor-not-allowed opacity-60" : ""}`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <div className="text-base font-bold text-slate-900">
                                {fmtTimeOnly(slot.startAt)} {"->"} {fmtTimeOnly(slot.endAt)}
                              </div>
                              <div className="mt-1 text-sm text-slate-600">{slot.service?.name ?? (slot.serviceId ? `Servicio #${slot.serviceId}` : "Servicio general")}</div>
                            </div>
                            <div
                              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                isSelected ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              {isSelected ? "Seleccionado" : "Elegir"}
                            </div>
                          </div>

                          <div className="mt-3 flex flex-wrap gap-2 text-xs">
                            <span className="rounded-full bg-slate-100 px-2 py-1 text-slate-700">Cupo {slot.capacity}</span>
                            <span className="rounded-full bg-cyan-50 px-2 py-1 text-cyan-800">{slot.isAutoGenerated ? "Automatico" : "Manual"}</span>
                          </div>

                          {slot.publicNote && <div className="mt-3 text-sm text-slate-600">{slot.publicNote}</div>}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </section>

            <aside className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm xl:sticky xl:top-24 xl:self-start">
              <div className="space-y-4">
                {!selected ? (
                  <div className="text-sm text-slate-500">Selecciona un horario para ver su detalle y enviar la solicitud.</div>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-sm font-bold uppercase tracking-wide text-slate-500">Resumen del slot</div>
                      <div className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">Listo para solicitar</div>
                    </div>

                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                      <div className="text-lg font-bold text-slate-900">{fmtDateOnly(selected.startAt)}</div>
                      <div className="mt-1 text-sm font-medium text-slate-700">
                        {fmtTimeOnly(selected.startAt)} {"->"} {fmtTimeOnly(selected.endAt)}
                      </div>
                    </div>

                    <div className="grid gap-2 text-sm">
                      <div>
                        <span className="font-semibold text-slate-700">Servicio:</span>{" "}
                        {selected.service?.name ?? (selected.serviceId ? `#${selected.serviceId}` : "General")}
                      </div>
                      <div>
                        <span className="font-semibold text-slate-700">Cupo:</span> {selected.capacity}
                      </div>
                      <div>
                        <span className="font-semibold text-slate-700">Origen:</span> {selected.isAutoGenerated ? "Horario automatico" : "Creado manualmente"}
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-sm text-slate-700">
                      <span className="font-semibold text-slate-700">Nota publica:</span> {selected.publicNote ?? "-"}
                    </div>
                  </>
                )}

                <div>
                  <label className="field-label">Motivo (requerido)</label>
                  <textarea
                    className="field-input min-h-28"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Ej: Consulta general / tramite / revision..."
                    disabled={hasBlockingRequest}
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  <button disabled={loading || !slotId || !reason.trim() || hasBlockingRequest} className="btn-primary">
                    {loading ? "Enviando..." : "Crear solicitud"}
                  </button>
                  <button type="button" className="btn-secondary" onClick={() => nav("/app")}>
                    Cancelar
                  </button>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </form>
    </div>
  );
}
