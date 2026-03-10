import { useEffect, useState } from "react";
import { googleStatus } from "../../../api/google.api";
import { approveRequest, inboxRequests, rejectRequest } from "../../../api/requests.api";
import EmptyState from "../../../components/feedback/EmptyState";
import ErrorAlert from "../../../components/feedback/ErrorAlert";
import LoadingCard from "../../../components/feedback/LoadingCard";
import type { AppointmentRequest } from "../../../types/api.types";
import { fmtDateOnly, fmtDateTime, fmtTimeOnly } from "../../../utils/dates";
import { pickApiMessage } from "../../../utils/format";

export default function RequestInboxPage() {
  const [items, setItems] = useState<AppointmentRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [gConnected, setGConnected] = useState<boolean | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [noteById, setNoteById] = useState<Record<string, string>>({});

  async function load() {
    setErr(null);
    setLoading(true);
    try {
      const [data, gs] = await Promise.allSettled([inboxRequests(), googleStatus()]);
      if (data.status === "fulfilled") setItems(data.value);
      if (gs.status === "fulfilled") setGConnected(gs.value.connected);
      else setGConnected(null);
    } catch (e: any) {
      setErr(pickApiMessage(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function onApprove(id: string) {
    if (!gConnected) return;
    setBusyId(id);
    setErr(null);
    try {
      await approveRequest(id);
      await load();
    } catch (e: any) {
      setErr(pickApiMessage(e));
    } finally {
      setBusyId(null);
    }
  }

  async function onReject(id: string) {
    if (!gConnected) return;
    setBusyId(id);
    setErr(null);
    try {
      await rejectRequest(id, noteById[id] || undefined);
      await load();
    } catch (e: any) {
      setErr(pickApiMessage(e));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="page-card flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="section-title">Inbox (PENDING)</h1>
          <p className="section-subtitle">Aprobar bloquea el slot. Rechazar libera disponibilidad segun reglas del backend.</p>
        </div>
        <button className="btn-secondary" onClick={load} disabled={loading}>
          Recargar
        </button>
      </div>

      <ErrorAlert message={err} />
      {gConnected === false && <div className="app-alert-error">Debes conectar Google Calendar para aprobar o rechazar solicitudes.</div>}

      {loading ? (
        <LoadingCard />
      ) : items.length === 0 ? (
        <EmptyState message="No hay solicitudes pendientes." />
      ) : (
        <div className="space-y-3">
          {items.map((r) => (
            <div key={r.id} className="page-card">
              <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div className="space-y-1">
                  <div className="text-base font-bold text-slate-900">
                    Request #{r.id} | Usuario: {r.user?.email ?? `#${r.userId}`}
                  </div>
                  {r.slot ? (
                    <div className="text-sm text-slate-600">
                      <div>Slot: {fmtDateOnly(r.slot.startAt)}</div>
                      <div className="font-medium text-slate-700">
                        {fmtTimeOnly(r.slot.startAt)} {"->"} {fmtTimeOnly(r.slot.endAt)}
                      </div>
                    </div>
                  ) : (
                    <div className="text-sm text-slate-600">Slot: #{r.slotId}</div>
                  )}
                  <div className="text-sm text-slate-700">Reason: {r.reason}</div>
                  {r.slot?.publicNote && <div className="text-sm text-slate-700">Nota: {r.slot.publicNote}</div>}
                </div>

                <div className="flex w-full flex-col gap-2 md:w-80">
                  <textarea
                    className="field-input mt-0 min-h-20"
                    placeholder="decisionNote (para rechazo, opcional)"
                    value={noteById[r.id] ?? ""}
                    onChange={(e) => setNoteById((s) => ({ ...s, [r.id]: e.target.value }))}
                  />

                  <div className="flex gap-2">
                    <button disabled={busyId === r.id || !gConnected} className="btn-success flex-1" onClick={() => onApprove(r.id)}>
                      {busyId === r.id ? "Procesando..." : "Aprobar"}
                    </button>
                    <button disabled={busyId === r.id || !gConnected} className="btn-danger flex-1" onClick={() => onReject(r.id)}>
                      {busyId === r.id ? "Procesando..." : "Rechazar"}
                    </button>
                  </div>

                  <div className="text-xs text-slate-500">
                    Estado actual: {r.status} | Creado: {fmtDateTime(r.createdAt)}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
