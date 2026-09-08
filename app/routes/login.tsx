import { Eye, EyeOff, Loader2, Lock, User } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { useAuthStore } from "~/stores/auth";
import { supabase, SUPABASE_ANON_KEY, SUPABASE_URL } from "~/utils/supabase";

interface PatientLoginResponse {
  session?: { access_token: string; refresh_token: string; expires_at?: number };
  user?: { id: string; email?: string; user_metadata?: Record<string, unknown> };
  error?: string;
}

export default function Login() {
  const navigate = useNavigate();
  const setUser = useAuthStore((s) => s.setUser);
  const [dni, setDni] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const doc = dni.trim();
    if (!doc || !password) {
      toast.error("Completa Nro. documento y contraseña.");
      return;
    }
    if (doc.length > 20) {
      toast.error("Nro. documento no válido.");
      return;
    }
    setIsLoading(true);
    try {
      if (SUPABASE_URL.startsWith("https://placeholder.")) {
        toast.error("Configura VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY en el archivo .env");
        setIsLoading(false);
        return;
      }
      const res = await fetch(`${SUPABASE_URL}/functions/v1/patient-login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({ dni: doc, password }),
      });
      const data: PatientLoginResponse = await res.json();

      if (!res.ok) {
        const message = data?.error ?? "Credenciales incorrectas";
        toast.error(message);
        return;
      }

      if (!data.session) {
        toast.error("Credenciales incorrectas");
        return;
      }

      const { error } = await supabase.auth.setSession(data.session);
      if (error) {
        toast.error(error.message ?? "Error al iniciar sesión");
        return;
      }

      const { data: sessionData } = await supabase.auth.getSession();
      setUser(sessionData.session?.user ?? null);

      toast.success("Sesión iniciada");
      navigate("/mis-examenes", { replace: true });
    } catch {
      toast.error("Error de conexión. Intenta de nuevo.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="brand-canvas flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-7 flex flex-col items-center text-center">
          <span className="mb-4 flex size-16 items-center justify-center rounded-2xl bg-card shadow-md ring-1 ring-primary/10">
            <img src="/logo.svg" alt="Health at Home" className="size-10" />
          </span>
          <h1 className="text-xl font-bold tracking-tight text-primary">
            Portal de Resultados
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Consulta tus exámenes de laboratorio
          </p>
        </div>

        <div className="rounded-2xl border border-primary/10 bg-card p-6 shadow-lg">
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div className="space-y-2">
              <Label htmlFor="dni">Nro. documento</Label>
              <div className="relative">
                <User
                  aria-hidden
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  id="dni"
                  name="dni"
                  type="text"
                  inputMode="numeric"
                  placeholder="DNI, CE o pasaporte"
                  value={dni}
                  onChange={(e) => setDni(e.target.value)}
                  autoComplete="username"
                  autoFocus
                  maxLength={20}
                  disabled={isLoading}
                  className="h-11 pl-9"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Contraseña</Label>
              <div className="relative">
                <Lock
                  aria-hidden
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Tu contraseña"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  disabled={isLoading}
                  className="h-11 px-9"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                  aria-pressed={showPassword}
                  disabled={isLoading}
                  className="absolute right-2 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                >
                  {showPassword ? (
                    <EyeOff aria-hidden className="size-4" />
                  ) : (
                    <Eye aria-hidden className="size-4" />
                  )}
                </button>
              </div>
            </div>

            <Button type="submit" size="lg" className="w-full" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 aria-hidden className="size-4 animate-spin" />
                  Iniciando sesión…
                </>
              ) : (
                "Iniciar sesión"
              )}
            </Button>
          </form>
        </div>

        <p className="mt-6 text-center text-xs leading-relaxed text-muted-foreground">
          ¿Problemas para ingresar? Comunícate con Health at Home.
          <br />
          Tus datos de salud están protegidos.
        </p>
      </div>
    </div>
  );
}
