import { useState } from "react";
import { Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { RolesPanel } from "./RolesPanel";
import { UsuariosPanel } from "./UsuariosPanel";

export default function CuentasPage() {
  const [rolesAbierto, setRolesAbierto] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button
          type="button"
          size="sm"
          className="bg-[#ac59db] hover:bg-[#8e3fbf]"
          onClick={() => setRolesAbierto(true)}
        >
          <Settings2 />
          Roles y permisos
        </Button>
      </div>

      <UsuariosPanel />

      <Sheet open={rolesAbierto} onOpenChange={setRolesAbierto}>
        <SheetContent
          side="center"
          title="Roles y permisos"
          className="w-[min(96vw,720px)] max-w-none overflow-y-auto"
        >
          <RolesPanel />
        </SheetContent>
      </Sheet>
    </div>
  );
}
