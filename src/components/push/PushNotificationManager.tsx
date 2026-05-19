"use client";
/**
 * components/push/PushNotificationManager.tsx
 *
 * Solicita permiso y gestiona la suscripción Web Push del usuario.
 * Renderiza un banner de opt-in si el usuario no ha decidido aún.
 */
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Bell, BellOff, X } from "lucide-react";
import { usePushNotifications } from "@/hooks/usePushNotifications";

const HIDDEN_ON = ["/", "/login", "/onboarding", "/settings/export"];

export function PushNotificationManager() {
  const pathname = usePathname();
  const { status, subscribe, unsubscribe, isSupported } = usePushNotifications();
  const [dismissed, setDismissed] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const d = localStorage.getItem("push-banner-dismissed");
    if (d) setDismissed(true);
  }, []);

  if (HIDDEN_ON.includes(pathname)) return null;
  if (!mounted || !isSupported || dismissed) return null;
  if (status === "granted" || status === "denied") return null;

  return (
    <div
      role="dialog"
      aria-label="Activar notificaciones"
      className="relative mx-5 mt-5 rounded-2xl border border-green-100 bg-white p-4
                 text-[var(--color-text-primary)] shadow-[0_12px_32px_rgba(22,41,32,0.08)]"
    >
      {/* Cerrar sin decidir */}
      <button
        onClick={() => {
          setDismissed(true);
          localStorage.setItem("push-banner-dismissed", "1");
        }}
        className="absolute right-3 top-3 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
        aria-label="Cerrar"
      >
        <X size={16} />
      </button>

      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center
                         rounded-full bg-[var(--color-primary-light)] text-[var(--color-primary-dark)]">
          <Bell size={18} />
        </span>
        <div>
          <p className="text-sm font-semibold text-[var(--color-text-primary)]">
            Recordatorios de comidas
          </p>
          <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
            Activa las notificaciones para recibir recordatorios de desayuno,
            almuerzo, cena y tu resumen diario.
          </p>
        </div>
      </div>

      <div className="mt-4 flex gap-2">
        <button
          onClick={subscribe}
          className="flex-1 rounded-xl bg-[var(--color-primary)] px-3 py-2 text-sm font-medium
                     text-white transition hover:bg-[var(--color-primary-dark)] active:scale-95"
        >
          Activar
        </button>
        <button
          onClick={() => {
            setDismissed(true);
            localStorage.setItem("push-banner-dismissed", "1");
          }}
          className="rounded-xl border border-green-100 px-3 py-2 text-sm
                     text-[var(--color-text-secondary)] transition hover:border-[var(--color-primary)]
                     hover:text-[var(--color-text-primary)]"
        >
          Ahora no
        </button>
      </div>
    </div>
  );
}

// ── Componente de configuración (para Settings page) ─────────
export function PushSettingsToggle() {
  const { status, subscribe, unsubscribe, isSupported } = usePushNotifications();

  if (!isSupported) {
    return (
      <p className="text-xs text-[var(--color-text-secondary)]">
        Tu navegador no soporta notificaciones push.
        {typeof navigator !== "undefined" &&
          /iPad|iPhone/.test(navigator.userAgent) &&
          " En iOS, instala la app en tu pantalla de inicio primero."}
      </p>
    );
  }

  return (
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-[var(--color-text-primary)]">
          Recordatorios push
        </p>
        <p className="text-xs text-[var(--color-text-secondary)]">
          {status === "granted"
            ? "Notificaciones activadas"
            : status === "denied"
            ? "Bloqueadas — actívalas en ajustes del navegador"
            : "Recibirás recordatorios de comidas y peso"}
        </p>
      </div>

      {status === "granted" ? (
        <button
          onClick={unsubscribe}
          className="flex items-center gap-1.5 rounded-full border border-[#fecaca]
                     bg-[#fef2f2] px-3 py-1.5 text-xs text-[#b91c1c] transition
                     hover:bg-[#fee2e2]"
        >
          <BellOff size={14} /> Desactivar
        </button>
      ) : (
        <button
          onClick={subscribe}
          disabled={status === "denied"}
          className="flex items-center gap-1.5 rounded-full bg-[var(--color-primary)] px-3 py-1.5
                     text-xs font-medium text-white hover:bg-[var(--color-primary-dark)] transition
                     disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Bell size={14} /> Activar
        </button>
      )}
    </div>
  );
}
