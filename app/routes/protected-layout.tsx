import { LogOut } from "lucide-react";
import { Navigate, Outlet, useNavigate } from "react-router";
import { toast } from "sonner";
import { Button } from "~/components/ui/button";
import { useAuthStore } from "~/stores/auth";
import { supabase } from "~/utils/supabase";

function initials(value: string) {
  const parts = value.trim().split(/\s+/).slice(0, 2);
  const letters = parts.map((part) => part.charAt(0)).join("");
  return letters.toUpperCase() || "P";
}

export default function ProtectedLayout() {
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const hasHydrated = useAuthStore((s) => s.hasHydrated);
  const user = useAuthStore((s) => s.user);

  if (!hasHydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <span className="text-sm text-muted-foreground">Verificando tu sesión…</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error("No pudimos cerrar la sesión. Inténtalo de nuevo.");
      return;
    }
    useAuthStore.getState().clearAuth();
    navigate("/login", { replace: true });
  }

  const meta = user?.user_metadata as Record<string, unknown> | undefined;
  const displayName =
    (meta?.name as string | undefined) ??
    (meta?.full_name as string | undefined) ??
    (meta?.patient_name as string | undefined) ??
    user?.email ??
    (meta?.login_email as string | undefined) ??
    "Paciente";

  return (
    <div className="brand-canvas flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 bg-primary shadow-sm">
        <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src="/logo.svg"
              alt="Health at Home"
              className="size-8 shrink-0 rounded bg-white/95 p-1"
            />
            <div className="min-w-0">
              <p className="truncate font-semibold leading-tight text-white">
                Portal de Resultados
              </p>
              <p className="hidden text-xs leading-tight text-white/70 sm:block">
                Health at Home — Laboratorio
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span
              className="flex items-center gap-2 rounded-full bg-white/10 py-1 pl-1 pr-1 sm:pr-3"
              title={displayName}
            >
              <span
                aria-hidden
                className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-primary"
              >
                {initials(displayName)}
              </span>
              <span className="hidden max-w-[160px] truncate text-sm text-white/90 sm:inline">
                {displayName}
              </span>
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label="Cerrar sesión"
              className="text-white hover:bg-white/15 hover:text-white"
              onClick={handleLogout}
            >
              <LogOut aria-hidden className="size-4" />
              <span className="hidden sm:inline">Salir</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 md:py-8">
        <Outlet />
      </main>

      <footer className="border-t border-primary/10 bg-card">
        <div className="mx-auto w-full max-w-4xl px-4 py-4 text-center text-xs text-muted-foreground">
          Health at Home — Portal de Pacientes
        </div>
      </footer>
    </div>
  );
}
