"use client";

import { BottomNav } from "@/components/layout/BottomNav";
import { PushNotificationManager } from "@/components/push/PushNotificationManager";
import { usePathname } from "next/navigation";

const ROUTES_WITH_BOTTOM_NAV = ["/dashboard", "/diary", "/recipes", "/analytics", "/settings"];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const hasBottomNav = ROUTES_WITH_BOTTOM_NAV.includes(pathname);
  const isDiary = pathname === "/diary";

  return (
    <div className="app-container">
      <main
        className={`app-content${hasBottomNav ? " app-content--with-bottom-nav" : ""}${isDiary ? " app-content--diary" : ""}`}
        id="page-content"
      >
        <PushNotificationManager />
        {children}
      </main>
      <BottomNav />
      <div id="app-modal-root" className="app-modal-root" />
    </div>
  );
}
