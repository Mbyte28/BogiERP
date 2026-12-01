import { CircleUserRound, LogOut, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { modulosVisibles } from "@/lib/auth";
import { Brand } from "./Brand";
import { SidebarNavItem } from "./NavItem";

interface SidebarProps {
  colapsado: boolean;
  onAlternar: () => void;
}

export function Sidebar({ colapsado, onAlternar }: SidebarProps) {
  const { sesion, cerrarSesion } = useAuth();
  const navegar = useNavigate();
  const modulos = modulosVisibles(sesion);

  async function alCerrarSesion() {
    await cerrarSesion();
    navegar("/login", { replace: true });
  }

  return (
    <aside className={`fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-line/70 bg-surface px-4 py-6 transition-[width] duration-200 lg:flex ${colapsado ? "w-[88px]" : "w-[264px]"}`}>
      <div className="px-2">
        <Brand compact={colapsado} />
      </div>

      <div className={`mt-8 flex items-center ${colapsado ? "justify-center" : "justify-between px-3"}`}>
        {!colapsado && <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-soft/70">Menú</p>}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onAlternar}
          aria-label={colapsado ? "Expandir sidebar" : "Colapsar sidebar"}
          title={colapsado ? "Expandir sidebar" : "Colapsar sidebar"}
        >
          {colapsado ? <PanelLeftOpen /> : <PanelLeftClose />}
        </Button>
      </div>
      <nav className="mt-3 flex flex-col gap-1" aria-label="Menú principal">
        {modulos.map((modulo) => (
          <SidebarNavItem key={modulo.key} modulo={modulo} compact={colapsado} />
        ))}
      </nav>

      <div className={`mt-auto border-t border-line/70 pt-4 ${colapsado ? "flex flex-col items-center gap-2" : "px-2"}`}>
        <div className={`flex items-center ${colapsado ? "justify-center" : "gap-3"}`}>
          <CircleUserRound className="size-10 shrink-0 text-primary-600" strokeWidth={1.7} aria-hidden="true" />
          {!colapsado && (
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold leading-tight text-ink">{sesion?.username ?? "Usuario"}</p>
              <p className="truncate text-[11px] text-ink-soft">{sesion?.rol ?? ""}</p>
            </div>
          )}
        </div>
        <Button
          type="button"
          variant={colapsado ? "ghost" : "outline"}
          size={colapsado ? "icon" : "default"}
          className={colapsado ? "size-10" : "mt-3 w-full"}
          onClick={alCerrarSesion}
          aria-label="Cerrar sesión"
          title="Cerrar sesión"
        >
          <LogOut />
          {!colapsado && "Cerrar sesión"}
        </Button>
      </div>
    </aside>
  );
}
