"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AppLoadingScreen } from "./AppLoadingScreen";

export function PreparingScreen({ message = "Preparando tu panel..." }: { message?: string }) {
  return <AppLoadingScreen message={message} />;
}

export function SplashScreen({ destination }: { destination: string }) {
  const router = useRouter();

  useEffect(() => {
    const timer = setTimeout(() => router.push(destination), 1800);
    return () => clearTimeout(timer);
  }, [destination, router]);

  return (
    <div
      className="entry-screen entry-screen--splash"
      style={{ minHeight: "100dvh", backgroundColor: "var(--color-primary)" }}
    >
      <div className="splash-orbit">
        <div className="splash-mark">◉</div>
      </div>
      <h1>NutriApp</h1>
      <p>Nutrición precisa, privada y tuya</p>
      <span>Planificando desde datos reales</span>
    </div>
  );
}
