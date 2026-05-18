"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, BookOpen, ChefHat, Home, UserRound } from "lucide-react";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Inicio", icon: Home },
  { href: "/diary", label: "Diario", icon: BookOpen },
  { href: "/recipes", label: "Recetas", icon: ChefHat },
  { href: "/analytics", label: "Análisis", icon: BarChart3 },
  { href: "/settings", label: "Perfil", icon: UserRound },
] as const;

const VISIBLE_ON = ["/dashboard", "/diary", "/recipes", "/analytics", "/settings"];

export function BottomNav() {
  const pathname = usePathname();

  if (!VISIBLE_ON.includes(pathname)) {
    return null;
  }

  return (
    <nav className="bottom-nav" aria-label="Navegación principal">
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);

        return (
          <Link
            key={href}
            href={href}
            className={`bottom-nav__item${active ? " bottom-nav__item--active" : ""}`}
            aria-current={active ? "page" : undefined}
          >
            <Icon className="bottom-nav__icon" size={20} strokeWidth={2.25} aria-hidden="true" />
            <span className="bottom-nav__label">{label}</span>
            <span className="bottom-nav__dot" aria-hidden="true" />
          </Link>
        );
      })}
    </nav>
  );
}
