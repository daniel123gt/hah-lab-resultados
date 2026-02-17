import { LogOut } from "lucide-react";
import { Outlet, useNavigate } from "react-router";
import { Button } from "~/components/ui/button";
import { supabase } from "~/utils/supabase";
import { useAuthStore } from "~/stores/auth";

export default function ProtectedLayout() {
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const hasHydrated = useAuthStore((s) => s.hasHydrated);
  const user = useAuthStore((s) => s.user);

  if (!hasHydrated) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="size-8 animate-spin rounded-full border-2 border-[#1F3666] border-t-transparent" />
      </div>
    );
  }

  if (!isAuthenticated) {
    navigate("/login", { replace: true });
    return null;
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    useAuthStore.getState().clearAuth();
    navigate("/login", { replace: true });
  }

  const displayEmail =
    user?.email ??
    (user?.user_metadata?.login_email as string | undefined) ??
    "Paciente";

  return (
    <div className="flex min-h-screen flex-col bg-[var(--color-soft-blue)]">
      <header
        className="sticky top-0 z-10 flex items-center justify-between border-b border-[#1F3666]/20 px-4 py-3 shadow-sm"
        style={{ backgroundColor: "#1F3666" }}
      >
        <div className="flex items-center gap-3">
          <img
            src="/logo.svg"
            alt="Health at Home"
            className="h-8 w-auto"
          />
          <h1 className="text-lg font-semibold text-white">
            Portal de Resultados de Laboratorio
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="max-w-[180px] truncate text-sm text-white/90" title={displayEmail}>
            {displayEmail}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-white hover:bg-white/20 hover:text-white"
            onClick={handleLogout}
          >
            <LogOut className="mr-1 size-4" />
            Cerrar sesión
          </Button>
        </div>
      </header>

      <main className="flex-1 p-4 md:p-6">
        <Outlet />
      </main>

      <footer
        className="border-t border-[#1F3666]/20 py-3 text-center text-sm text-muted-foreground"
        style={{ backgroundColor: "#1F3666" }}
      >
        <span className="text-white/90">Health at Home — Portal de Pacientes</span>
      </footer>
    </div>
  );
}
