import { useState } from "react";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { RolesPanel } from "./RolesPanel";
import { UsuariosPanel } from "./UsuariosPanel";

export default function CuentasPage() {
  const [rolesAbierto, setRolesAbierto] = useState(false);

  return (
    <div className="space-y-6">
      <UsuariosPanel onAbrirRoles={() => setRolesAbierto(true)} />

      <Sheet open={rolesAbierto} onOpenChange={setRolesAbierto}>
        <SheetContent
          side="center"
          title="Roles y permisos"
          className="w-[min(96vw,720px)] max-w-none overflow-hidden"
        >
          <div className="h-full min-h-0 overflow-y-auto pr-2">
            <RolesPanel />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
