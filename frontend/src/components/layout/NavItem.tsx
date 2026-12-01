import { NavLink } from "react-router-dom";
import type { Modulo } from "@/lib/navigation";
import { cn } from "@/lib/utils";

interface SidebarNavItemProps {
  modulo: Modulo;
  onNavigate?: () => void;
  compact?: boolean;
}

export function SidebarNavItem({ modulo, onNavigate, compact = false }: SidebarNavItemProps) {
  const Icono = modulo.icono;

  return (
    <NavLink
      to={modulo.ruta}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          "flex min-h-11 items-center rounded-xl text-sm font-medium transition-colors",
          compact ? "justify-center px-2" : "gap-3 px-3",
          isActive
            ? "bg-primary-50 text-primary-600"
            : "text-ink-soft hover:bg-app hover:text-ink",
        )
      }
    >
      <Icono size={19} strokeWidth={1.8} aria-hidden="true" />
      <span className={compact ? "sr-only" : "truncate"}>{modulo.nombre}</span>
    </NavLink>
  );
}
