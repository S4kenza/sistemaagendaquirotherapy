import { Link, Outlet, useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/auth.store";

export default function AppShell() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const nav = useNavigate();

  const isSecretary = user?.role === "SECRETARY" || user?.role === "ADMIN";
  const shellWidth = "max-w-[1800px]";

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-white/60 bg-white/75 backdrop-blur-md">
        <div className={`mx-auto flex w-full ${shellWidth} flex-wrap items-center justify-between gap-3 px-4 py-4 md:px-6`}>
          <div className="flex min-w-0 items-center gap-3">
            <Link to="/app" className="rounded-lg bg-slate-900 px-3 py-1 text-sm font-extrabold tracking-wide text-white">
              AGENDA
            </Link>
            <span className="truncate text-xs font-medium text-slate-600 md:text-sm">
              {user ? `${user.email} (${user.role})` : ""}
            </span>
          </div>

          <nav className="flex flex-wrap items-center gap-2 text-sm">
            <Link to="/app" className="btn-secondary">
              Calendario
            </Link>
            <Link to="/request" className="btn-secondary">
              Solicitar
            </Link>
            <Link to="/profile" className="btn-secondary">
              Perfil
            </Link>
            {isSecretary && (
              <>
                <Link to="/secretary" className="btn-secondary">
                  Secretary
                </Link>
                <Link to="/secretary/slots" className="btn-secondary">
                  Slots
                </Link>
                <Link to="/secretary/inbox" className="btn-secondary">
                  Inbox
                </Link>
                <Link to="/secretary/scheduled" className="btn-secondary">
                  Agendadas
                </Link>
              </>
            )}

            <button
              className="btn-primary"
              onClick={() => {
                logout();
                nav("/login");
              }}
            >
              Salir
            </button>
          </nav>
        </div>
      </header>

      <main className={`mx-auto w-full ${shellWidth} px-4 pb-8 pt-6 md:px-6`}>
        <Outlet />
      </main>
    </div>
  );
}
