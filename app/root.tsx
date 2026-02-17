import { Suspense, useEffect } from "react";
import { Outlet } from "react-router";
import { Toaster } from "sonner";
import { supabase } from "~/utils/supabase";
import { useAuthStore } from "~/stores/auth";
import "~/app.css";

export default function Root() {
  const setUser = useAuthStore((s) => s.setUser);
  const setHydrated = useAuthStore((s) => s.setHydrated);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setHydrated(true);
    });
  }, [setUser, setHydrated]);

  return (
    <>
      <Toaster position="top-center" richColors closeButton />
      <Suspense fallback={<div className="flex min-h-screen items-center justify-center text-muted-foreground">Cargando...</div>}>
        <Outlet />
      </Suspense>
    </>
  );
}
