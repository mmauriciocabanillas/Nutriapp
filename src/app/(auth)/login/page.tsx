"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/db/supabase";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PreparingScreen } from "@/components/entry/SplashScreen";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async () => {
    setError(null);
    if (!email || !password) {
      setError("Email y contraseña requeridos");
      return;
    }
    setLoading(true);
    let authenticated = false;
    try {
      const { error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (authError) {
        setError("Credenciales incorrectas");
      } else {
        authenticated = true;
        setRedirecting(true);
        router.refresh();
        router.push("/");
      }
    } catch {
      setError("Error de conexión");
    } finally {
      if (!authenticated) {
        setLoading(false);
      }
    }
  };

  if (redirecting) {
    return <PreparingScreen message="Preparando tu panel..." />;
  }

  return (
    <div className="entry-screen entry-screen--login">
      <header className="entry-header">
        <div className="entry-logo">◉</div>
        <p>Bienvenido de vuelta 👋</p>
        <h1>Te extrañamos por aquí</h1>
      </header>

      <div className="entry-form">
        <Input
          label="Email"
          type="email"
          inputMode="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="tu@email.com"
        />
        <Input
          label="Contraseña"
          type={showPassword ? "text" : "password"}
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="••••••••"
          suffix={
            <button
              type="button"
              className="entry-inline-action"
              onClick={() => setShowPassword((value) => !value)}
            >
              {showPassword ? "Ocultar" : "Ver"}
            </button>
          }
        />

        <div className="entry-help">¿Olvidaste tu contraseña?</div>

        {error && (
          <p className="entry-error">{error}</p>
        )}

        <Button
          onClick={handleLogin}
          loading={loading}
          fullWidth
          size="lg"
          className="lifefit-primary-button"
        >
          {loading ? "Iniciando sesión..." : "Entrar"}
        </Button>
      </div>

      <p className="entry-footnote">
        App de uso personal. Sin registro público.
      </p>
    </div>
  );
}
