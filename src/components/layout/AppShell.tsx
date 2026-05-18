import { BottomNav } from "@/components/layout/BottomNav";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="app-container">
      <main className="app-content" id="page-content">
        {children}
      </main>
      <BottomNav />
      <div id="app-modal-root" className="app-modal-root" />
    </div>
  );
}
