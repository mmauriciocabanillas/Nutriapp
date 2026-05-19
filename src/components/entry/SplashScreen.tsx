"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function PreparingScreen({ message = "Preparando tu panel..." }: { message?: string }) {
  return (
    <div className="entry-screen entry-screen--preparing" role="status" aria-live="polite">
      <div className="preparing-spinner" aria-hidden="true" />
      <h1>NutriApp</h1>
      <p>{message}</p>
    </div>
  );
}

export function SplashScreen({ destination }: { destination: string }) {
  const router = useRouter();

  useEffect(() => {
    const timer = setTimeout(() => router.push(destination), 1800);
    return () => clearTimeout(timer);
  }, [destination, router]);

  return (
    <div className="entry-screen entry-screen--splash">
      <div className="splash-orbit">
        <div className="splash-mark">◉</div>
      </div>
      <h1>NutriApp</h1>
      <p>Nutrición precisa, privada y tuya</p>
      <span>Planificando desde datos reales</span>
    </div>
  );
}
