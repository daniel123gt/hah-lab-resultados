import { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { supabase, SUPABASE_ANON_KEY, SUPABASE_URL } from "~/utils/supabase";
import { useAuthStore } from "~/stores/auth";

interface PatientLoginResponse {
  session?: { access_token: string; refresh_token?: string; expires_at?: number };
  user?: { id: string; email?: string; user_metadata?: Record<string, unknown> };
  error?: string;
}

export default function Login() {
  const navigate = useNavigate();
  const setUser = useAuthStore((s) => s.setUser);
  const [dni, setDni] = useState("");
  const [password, setPassword] = useState("");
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
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--color-soft-blue)] p-4">
      <div className="w-full max-w-sm">
        <Card className="border-primary/20 shadow-lg">
          <CardHeader className="space-y-1 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center">
              <img src="/logo.svg" alt="Health at Home" className="h-full w-auto" />
            </div>
            <CardTitle className="text-xl">Portal de Resultados de Laboratorio</CardTitle>
            <CardDescription>Ingresa con tu Nro. documento y contraseña</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="dni">Nro. documento</Label>
                <Input
                  id="dni"
                  type="text"
                  placeholder="DNI, CE o pasaporte"
                  value={dni}
                  onChange={(e) => setDni(e.target.value)}
                  autoComplete="username"
                  maxLength={20}
                  disabled={isLoading}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Contraseña</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Contraseña"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  disabled={isLoading}
                />
              </div>
              <Button
                type="submit"
                className="w-full bg-[#1F3666] hover:bg-[#1F3666]/90"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                    Iniciando sesión...
                  </>
                ) : (
                  "Iniciar sesión"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
        <p className="mt-4 text-center text-sm text-muted-foreground">
          Health at Home — Portal de Pacientes
        </p>
      </div>
    </div>
  );
}
