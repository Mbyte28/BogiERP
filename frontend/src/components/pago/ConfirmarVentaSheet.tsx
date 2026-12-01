import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { dinero } from "@/lib/inventario";

export function ConfirmarVentaSheet({
  abierto,
  total,
  onConfirmar,
  onCerrar,
}: {
  abierto: boolean;
  total: number;
  onConfirmar: () => void;
  onCerrar: () => void;
}) {
  return (
    <Sheet open={abierto} onOpenChange={(estado) => !estado && onCerrar()}>
      <SheetContent side="center" title="Confirmar venta" className="w-[min(92vw,380px)] rounded-3xl">
        <div className="text-center">
          <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary-50 text-primary-600">
            <CheckCircle2 size={22} />
          </span>
          <h3 className="mt-3 text-lg font-bold text-ink">¿Quieres confirmar la venta?</h3>
          <p className="mt-1 text-sm text-ink-soft">Total: {dinero(total)}</p>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <Button type="button" variant="outline" onClick={onCerrar}>Cancelar</Button>
          <Button type="button" onClick={onConfirmar}>Confirmar venta</Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
