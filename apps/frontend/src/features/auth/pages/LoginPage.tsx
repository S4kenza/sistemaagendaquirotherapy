import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { login, me } from "../../../api/auth.api";
import { useAuthStore } from "../../../store/auth.store";
import { pickApiMessage } from "../../../utils/format";

export default function LoginPage() {
  const nav = useNavigate();
  const loc = useLocation() as any;

  const setTokens = useAuthStore((s) => s.setTokens);
  const setUser = useAuthStore((s) => s.setUser);

  const [email, setEmail] = useState("admin@agenda.com");
  const [password, setPassword] = useState("Admin123!");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);

    try {
      const tokens = await login({ email, password });
      setTokens(tokens.accessToken, tokens.refreshToken);

      const meRes = await me();
      setUser(meRes.user);

      const role = meRes.user.role;
      const fallback = role === "SECRETARY" || role === "ADMIN" ? "/secretary" : "/app";
      const from = loc?.state?.from as string | undefined;
      const safeFrom = from && !["/", "/login", "/register"].includes(from) ? from : undefined;

      nav(safeFrom || fallback, { replace: true });
    } catch (e: any) {
      setErr(pickApiMessage(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto mt-8 w-full max-w-md md:mt-14">
      <div className="rounded-3xl border border-white/70 bg-white/90 p-7 shadow-xl shadow-slate-900/10 backdrop-blur-sm">
        <div className="mb-5">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-700">Agenda Platform</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">Iniciar sesion</h1>
          <p className="mt-2 text-sm text-slate-600">Accede a tu panel con correo y contrasena.</p>
        </div>

        {err && <div className="app-alert-error mb-4">{err}</div>}

        <form className="space-y-4" onSubmit={onSubmit}>
          <div>
            <label className="field-label">Correo</label>
            <input
              className="field-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="user@agenda.com"
            />
          </div>

          <div>
            <label className="field-label">Contrasena</label>
            <input
              className="field-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              placeholder="********"
            />
          </div>

          <button disabled={loading} className="btn-primary w-full">
            {loading ? "Ingresando..." : "Entrar"}
          </button>
        </form>

        <div className="mt-5 text-sm text-slate-600">
          No tienes cuenta?{" "}
          <Link className="font-semibold text-cyan-700 hover:text-cyan-800" to="/register">
            Registrate
          </Link>
        </div>

        <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-500">
          Demo: admin@agenda.com / Admin123! | secretary@agenda.com / Secretary123! | user@agenda.com / User123!
        </div>
      </div>
    </div>
  );
}
