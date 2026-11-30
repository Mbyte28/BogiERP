import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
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
  const { sesion } = useAuth();
  const modulos = modulosVisibles(sesion);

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

    </aside>
  );
}
