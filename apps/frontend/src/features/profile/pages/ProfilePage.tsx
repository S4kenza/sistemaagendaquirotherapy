import { useEffect, useState } from "react";
import { api } from "../../../api/client";
import { myRequests } from "../../../api/requests.api";
import EmptyState from "../../../components/feedback/EmptyState";
import ErrorAlert from "../../../components/feedback/ErrorAlert";
import LoadingCard from "../../../components/feedback/LoadingCard";
import { REQUEST_STATUS_UI } from "../../../constants/status-ui";
import { useAuthStore } from "../../../store/auth.store";
import type { AppointmentRequest, UserMe } from "../../../types/api.types";
import { fmtDateOnly, fmtTimeOnly } from "../../../utils/dates";
import { pickApiMessage } from "../../../utils/format";

type PatchProfileBody = {
  firstName?: string;
  lastName?: string;
  idNumber?: string | null;
  phone?: string | null;
  address?: string | null;
  birthDate?: string | null;
  notes?: string | null;
};

function toDateInputValue(value?: string | null) {
  if (!value) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const [datePart] = value.split("T");
  return /^\d{4}-\d{2}-\d{2}$/.test(datePart) ? datePart : "";
}

export default function ProfilePage() {
  const setUser = useAuthStore((s) => s.setUser);
  const storeUser = useAuthStore((s) => s.user);

  const [user, setLocalUser] = useState<UserMe | null>(storeUser);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [myItems, setMyItems] = useState<AppointmentRequest[]>([]);

  const [form, setForm] = useState({
    firstName: storeUser?.profile?.firstName ?? "",
    lastName: storeUser?.profile?.lastName ?? "",
    idNumber: storeUser?.profile?.idNumber ?? "",
    phone: storeUser?.profile?.phone ?? "",
    address: storeUser?.profile?.address ?? "",
    birthDate: toDateInputValue(storeUser?.profile?.birthDate),
    notes: storeUser?.profile?.notes ?? "",
  });

  function set<K extends keyof typeof form>(k: K, v: string) {
    setForm((s) => ({ ...s, [k]: v }));
  }

  function fieldStatus(value: string | null | undefined, missingMessage: string) {
    return value?.trim() ? value : missingMessage;
  }

  async function load() {
    setErr(null);
    setOk(null);
    setLoading(true);
    try {
      const [meRes, reqs] = await Promise.all([
        api.get<{ user: UserMe }>("/users/me"),
        myRequests(),
      ]);
      setLocalUser(meRes.data.user);
      setUser(meRes.data.user);
      setMyItems(reqs);

      setForm({
        firstName: meRes.data.user.profile?.firstName ?? "",
        lastName: meRes.data.user.profile?.lastName ?? "",
        idNumber: meRes.data.user.profile?.idNumber ?? "",
        phone: meRes.data.user.profile?.phone ?? "",
        address: meRes.data.user.profile?.address ?? "",
        birthDate: toDateInputValue(meRes.data.user.profile?.birthDate),
        notes: meRes.data.user.profile?.notes ?? "",
      });
    } catch (e: any) {
      setErr(pickApiMessage(e));
    } finally {
      setLoading(false);
    }
  }

  const pending = myItems.filter((r) => r.status === "PENDING");
  const approved = myItems.filter((r) => r.status === "APPROVED");
  const rejected = myItems.filter((r) => r.status === "REJECTED");

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setOk(null);
    setSaving(true);

    try {
      const body: PatchProfileBody = {
        firstName: form.firstName,
        lastName: form.lastName,
        idNumber: form.idNumber || null,
        phone: form.phone || null,
        address: form.address || null,
        birthDate: form.birthDate || null,
        notes: form.notes || null,
      };

      const res = await api.patch<{ user?: UserMe }>("/users/me/profile", body);
      if (res.data.user) {
        setLocalUser(res.data.user);
        setUser(res.data.user);
        setForm((current) => ({
          ...current,
          birthDate: toDateInputValue(res.data.user?.profile?.birthDate),
        }));
      }
      setOk("Perfil actualizado.");
    } catch (e: any) {
      setErr(pickApiMessage(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="page-card">
        <h1 className="section-title">Mi perfil</h1>
        <p className="section-subtitle">Actualiza tus datos personales.</p>
      </div>

      <ErrorAlert message={err} />
      {ok && <div className="app-alert-ok">{ok}</div>}

      {loading ? (
        <LoadingCard />
      ) : (
        <div className="grid gap-4 xl:grid-cols-12">
          <form className="page-card space-y-4 xl:col-span-5" onSubmit={onSave}>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
              Usuario: <span className="font-semibold">{user?.email}</span> | Rol: <span className="font-semibold">{user?.role}</span>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="field-label">Nombres</label>
                <input className="field-input" value={form.firstName} onChange={(e) => set("firstName", e.target.value)} />
              </div>
              <div>
                <label className="field-label">Apellidos</label>
                <input className="field-input" value={form.lastName} onChange={(e) => set("lastName", e.target.value)} />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="field-label">Cedula</label>
                <input className="field-input" value={form.idNumber} onChange={(e) => set("idNumber", e.target.value)} />
                <p className="mt-1 text-xs text-slate-500">{fieldStatus(form.idNumber, "Cedula no fue registrada.")}</p>
              </div>
              <div>
                <label className="field-label">Telefono</label>
                <input className="field-input" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
                <p className="mt-1 text-xs text-slate-500">{fieldStatus(form.phone, "Telefono no fue registrado.")}</p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="field-label">Direccion</label>
                <input className="field-input" value={form.address} onChange={(e) => set("address", e.target.value)} />
                <p className="mt-1 text-xs text-slate-500">{fieldStatus(form.address, "Direccion no fue registrada.")}</p>
              </div>
              <div>
                <label className="field-label">Nacimiento</label>
                <input className="field-input" value={form.birthDate} onChange={(e) => set("birthDate", e.target.value)} type="date" />
                <p className="mt-1 text-xs text-slate-500">{fieldStatus(form.birthDate, "Fecha de nacimiento no fue registrada.")}</p>
              </div>
            </div>

            <div>
              <label className="field-label">Notas</label>
              <textarea className="field-input min-h-24" value={form.notes} onChange={(e) => set("notes", e.target.value)} />
              <p className="mt-1 text-xs text-slate-500">{fieldStatus(form.notes, "Sin notas registradas.")}</p>
            </div>

            <button className="btn-primary" disabled={saving}>
              {saving ? "Guardando..." : "Guardar"}
            </button>
          </form>

          <div className="space-y-4 xl:col-span-7">
            <section className="overflow-hidden rounded-2xl border border-white/60 bg-white/90 shadow-lg shadow-slate-900/5">
              <div className={`${REQUEST_STATUS_UI.PENDING.sectionClass} px-4 py-2 text-sm font-bold text-white`}>Mis solicitudes - {REQUEST_STATUS_UI.PENDING.title}</div>
              <div className="divide-y divide-slate-100">
                {pending.length === 0 ? (
                  <EmptyState message="No tienes solicitudes pendientes." compact />
                ) : (
                  pending.map((r) => (
                    <div key={r.id} className="px-4 py-3 text-sm">
                      <div className="font-semibold text-slate-900">Request #{r.id}</div>
                      <div className="text-slate-700">
                        {r.slot ? `${fmtDateOnly(r.slot.startAt)} | ${fmtTimeOnly(r.slot.startAt)} -> ${fmtTimeOnly(r.slot.endAt)}` : `Slot #${r.slotId}`}
                      </div>
                      <div className="text-slate-600">Motivo: {r.reason}</div>
                    </div>
                  ))
                )}
              </div>
            </section>

            <section className="overflow-hidden rounded-2xl border border-white/60 bg-white/90 shadow-lg shadow-slate-900/5">
              <div className={`${REQUEST_STATUS_UI.APPROVED.sectionClass} px-4 py-2 text-sm font-bold text-white`}>Mi cita aprobada - {REQUEST_STATUS_UI.APPROVED.title}</div>
              <div className="space-y-3 p-4">
                {approved.length === 0 ? (
                  <EmptyState message="No tienes solicitudes aprobadas." compact />
                ) : (
                  approved.map((r) => (
                    <div key={r.id} className="rounded-2xl border border-sky-200 bg-sky-50/70 p-4 shadow-sm">
                      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <div className="rounded-full bg-sky-600 px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">
                              Aprobada
                            </div>
                            <div className="text-sm font-semibold text-slate-700">Request #{r.id}</div>
                          </div>

                          {r.slot ? (
                            <div className="rounded-2xl border border-sky-300 bg-white p-4 shadow-sm">
                              <div className="text-xs font-bold uppercase tracking-[0.18em] text-sky-700">Fecha de la cita</div>
                              <div className="mt-2 text-xl font-extrabold tracking-tight text-slate-900">{fmtDateOnly(r.slot.startAt)}</div>
                              <div className="mt-1 text-lg font-bold text-sky-900">
                                {fmtTimeOnly(r.slot.startAt)} {"->"} {fmtTimeOnly(r.slot.endAt)}
                              </div>
                              <div className="mt-2 text-sm text-slate-600">Servicio: {r.slot.service?.name ?? "Consulta General"}</div>
                            </div>
                          ) : (
                            <div className="text-slate-700">Slot #{r.slotId}</div>
                          )}

                          <div className="rounded-xl border border-slate-200 bg-white/80 p-3 text-sm text-slate-700">
                            <span className="font-semibold text-slate-900">Motivo:</span> {r.reason}
                          </div>
                        </div>

                        <div className="w-full rounded-2xl border border-sky-200 bg-white/80 p-4 text-sm md:w-60">
                          <div className="text-xs font-bold uppercase tracking-wide text-slate-500">Estado</div>
                          <div className="mt-2 text-base font-extrabold text-sky-900">Lista para asistir</div>
                          <div className="mt-3 text-slate-600">Llega unos minutos antes de tu horario.</div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>

            <section className="overflow-hidden rounded-2xl border border-white/60 bg-white/90 shadow-lg shadow-slate-900/5">
              <div className={`${REQUEST_STATUS_UI.REJECTED.sectionClass} px-4 py-2 text-sm font-bold text-white`}>Mis solicitudes - {REQUEST_STATUS_UI.REJECTED.title}</div>
              <div className="divide-y divide-slate-100">
                {rejected.length === 0 ? (
                  <EmptyState message="No tienes solicitudes rechazadas." compact />
                ) : (
                  rejected.map((r) => (
                    <div key={r.id} className="px-4 py-3 text-sm">
                      <div className="font-semibold text-slate-900">Request #{r.id}</div>
                      <div className="text-slate-700">
                        {r.slot ? `${fmtDateOnly(r.slot.startAt)} | ${fmtTimeOnly(r.slot.startAt)} -> ${fmtTimeOnly(r.slot.endAt)}` : `Slot #${r.slotId}`}
                      </div>
                      <div className="text-slate-600">Motivo: {r.reason}</div>
                      <div className="text-slate-700">Nota de rechazo: {r.decisionNote?.trim() ? r.decisionNote : "Sin nota"}</div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
