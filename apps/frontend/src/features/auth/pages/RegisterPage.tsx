import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { me, register } from "../../../api/auth.api";
import { useAuthStore } from "../../../store/auth.store";
import { pickApiMessage } from "../../../utils/format";

export default function RegisterPage() {
  const nav = useNavigate();
  const setTokens = useAuthStore((s) => s.setTokens);
  const setUser = useAuthStore((s) => s.setUser);

  const [form, setForm] = useState({
    email: "",
    password: "",
    firstName: "",
    lastName: "",
    idNumber: "",
    phone: "",
    address: "",
    birthDate: "",
    notes: "",
  });

  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  function set<K extends keyof typeof form>(k: K, v: string) {
    setForm((s) => ({ ...s, [k]: v }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);

    try {
      const tokens = await register({
        email: form.email,
        password: form.password,
        profile: {
          firstName: form.firstName,
          lastName: form.lastName,
          idNumber: form.idNumber || undefined,
          phone: form.phone || undefined,
          address: form.address || undefined,
          birthDate: form.birthDate || undefined,
          notes: form.notes || undefined,
        },
      });

      setTokens(tokens.accessToken, tokens.refreshToken);

      const meRes = await me();
      setUser(meRes.user);

      nav("/app", { replace: true });
    } catch (e: any) {
      setErr(pickApiMessage(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto mt-8 w-full max-w-3xl md:mt-12">
      <div className="rounded-3xl border border-white/70 bg-white/90 p-6 shadow-xl shadow-slate-900/10 backdrop-blur-sm md:p-8">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-700">New Account</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">Registro</h1>
          <p className="mt-2 text-sm text-slate-600">Crea tu cuenta de usuario.</p>
        </div>

        {err && <div className="app-alert-error mb-4">{err}</div>}

        <form className="grid gap-4" onSubmit={onSubmit}>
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
              <label className="field-label">Correo</label>
              <input className="field-input" value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="tu@correo.com" />
            </div>
            <div>
              <label className="field-label">Contrasena</label>
              <input className="field-input" value={form.password} onChange={(e) => set("password", e.target.value)} type="password" placeholder="Minimo seguro" />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="field-label">Cedula (opcional)</label>
              <input className="field-input" value={form.idNumber} onChange={(e) => set("idNumber", e.target.value)} />
            </div>
            <div>
              <label className="field-label">Telefono (opcional)</label>
              <input className="field-input" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="field-label">Direccion (opcional)</label>
              <input className="field-input" value={form.address} onChange={(e) => set("address", e.target.value)} />
            </div>
            <div>
              <label className="field-label">Fecha nacimiento (opcional)</label>
              <input className="field-input" value={form.birthDate} onChange={(e) => set("birthDate", e.target.value)} type="date" />
            </div>
          </div>

          <div>
            <label className="field-label">Notas (opcional)</label>
            <textarea className="field-input min-h-24" value={form.notes} onChange={(e) => set("notes", e.target.value)} />
          </div>

          <button disabled={loading} className="btn-primary">
            {loading ? "Creando..." : "Crear cuenta"}
          </button>
        </form>

        <div className="mt-5 text-sm text-slate-600">
          Ya tienes cuenta?{" "}
          <Link className="font-semibold text-cyan-700 hover:text-cyan-800" to="/login">
            Inicia sesion
          </Link>
        </div>
      </div>
    </div>
  );
}
