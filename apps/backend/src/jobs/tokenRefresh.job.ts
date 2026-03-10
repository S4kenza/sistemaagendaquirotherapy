// Google token refresh job
/**
 * Opcional:
 * - En vez de depender de refresh “on-demand” cuando haces calendar.events.list/insert,
 *   puedes correr un job que revise tokens expirados y los refresque.
 * - Como google-auth-library puede refrescar automáticamente al hacer request
 *   (si hay refresh_token), este job NO es obligatorio.
 */
export async function tokenRefreshJob() {
  // placeholder
  return;
}