"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function SplashScreen({ destination }: { destination: string }) {
  const router = useRouter();

  useEffect(() => {
    const timer = setTimeout(() => router.push(destination), 1800);
    return () => clearTimeout(timer);
  }, [destination, router]);

  return (
    <div className="entry-screen entry-screen--splash">
      <div className="splash-mark">◉</div>
      <h1>NutriApp</h1>
      <p>Nutrición precisa, privada y tuya</p>
    </div>
  );
}
